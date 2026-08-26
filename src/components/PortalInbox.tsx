'use client';
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  ChangeEvent,
  KeyboardEvent,
} from 'react';

interface Message {
  sender: string;
  text?: string;           // optional – a message can be image‑only
  image?: string;          // public S3 URL returned by the upload endpoint
  ts: number;
}

interface PortalInboxProps {
  displayName: string;
  onExit: () => void;      // called when the user logs out (exit button or auto‑lock)
}

/* ----------  CONFIGURATION ---------- */
const INACTIVITY_MS = 300_000; // 5 minutes → auto‑lock
/* ------------------------------------ */

function formatTime(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ----------  LOGOUT HELPERS ---------- */
async function logoutSession() {
  // best‑effort request; keep it “keepalive” so it works on pagehide
  try {
    await fetch('/api/auth', { method: 'DELETE', keepalive: true });
  } catch {
    // ignore – the request is just a cleanup call
  }
}

/* ----------  COMPONENT ---------- */
export default function PortalInbox({ displayName, onExit }: PortalInboxProps) {
  /* ----------  STATE ---------- */
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [, forceRender] = useState(0); // ticks every 30 s to refresh relative times

  /* ----------  SCROLL TO BOTTOM ---------- */
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages]);

  /* ----------  RELATIVE‑TIME REFRESH ---------- */
  useEffect(() => {
    const id = setInterval(() => forceRender((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  /* ----------  INACTIVITY TIMER ---------- */
  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      handleExit(); // auto‑lock after 5 min of no activity
    }, INACTIVITY_MS);
  }, []);

  const clearInactivityTimer = () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = null;
  };

  // start timer on mount
  useEffect(() => {
    resetInactivityTimer();
    return () => clearInactivityTimer();
  }, [resetInactivityTimer]);

  // any user interaction resets the timer
  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    const handler = () => resetInactivityTimer();
    events.forEach((ev) => window.addEventListener(ev, handler, { passive: true }));
    return () => events.forEach((ev) => window.removeEventListener(ev, handler));
  }, [resetInactivityTimer]);

  /* ----------  PAGE VISIBILITY (TAB‑HIDE / PHONE‑LOCK) ---------- */
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) handleExit();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [handleExit]);

  /* ----------  PAGEHIDE (BEST‑EFFORT LOGOUT) ---------- */
  useEffect(() => {
    const onPageHide = () => {
      fetch('/api/auth', { method: 'DELETE', keepalive: true }).catch(() => {});
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  /* ----------  POLL MESSAGES (EVERY 2 s) ---------- */
  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const res = await fetch('/api/messages');
        if (res.status === 401) {
          // session expired → go back to the homepage
          onExit();
          return;
        }
        if (res.ok) {
          const { data } = await res.json();
          if (active) setMessages(data ?? []);
        }
      } catch {
        // ignore transient network errors
      }
    }

    poll();                         // initial load
    const id = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [onExit]);

  /* ----------  LOGOUT (EXIT BUTTON) ---------- */
  const handleExit = useCallback(async () => {
    clearInactivityTimer();
    await logoutSession();
    onExit();
  }, [onExit]);

  /* ----------  DELETE CHAT (WIPES REDIS + S3) ---------- */
  async function handleDeleteChat() {
    if (!confirm('Delete the entire chat history? This cannot be undone.')) return;
    clearInactivityTimer();
    try {
      await fetch('/api/messages', { method: 'DELETE' });
    } catch {
      // best‑effort
    }
    onExit();
  }

  /* ----------  SEND TEXT MESSAGE ---------- */
  async function sendMessage() {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setText('');
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: displayName, text: trimmed }),
      });
      if (res.ok) {
        const { data } = await res.json();
        setMessages(data ?? []);
      }
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  /* ----------  IMAGE UPLOAD HANDLER ---------- */
  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // 1️⃣ ask the backend for a presigned PUT URL
      const presignRes = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, filetype: file.type }),
      });

      if (!presignRes.ok) throw new Error('Could not create upload URL');

      const { uploadUrl, fileUrl, fileKey } = await presignRes.json();

      // 2️⃣ upload the file directly to S3 (browser → S3)
      const uploadToS3 = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });

      if (!uploadToS3.ok) throw new Error('S3 upload failed');

      // 3️⃣ send a chat‑message that references the image
      const msgRes = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: displayName,
          image: fileUrl,          // public URL that the browser can load
          imageKey: fileKey,       // stored only so the DELETE route can clean it up
        }),
      });

      if (msgRes.ok) {
        const { data } = await msgRes.json();
        setMessages(data ?? []);
      }
    } catch (err) {
      console.error(err);
      alert('Upload failed – see console for details');
    } finally {
      setUploading(false);
      // reset the file input so the same file can be selected again later
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  /* ----------  RENDER ---------- */
  return (
    <div className="portal-wrap">
      {/* ----- HEADER ---------------------------------------------------- */}
      <div className="portal-header">
        <div className="portal-header-left">
          <div className="portal-mini-seal">
            <span className="portal-mini-seal-text">PU</span>
            <span className="portal-mini-seal-sub">EST.</span>
          </div>
          <div>
            <div className="portal-header-title">Student Portal</div>
            <div className="portal-header-sub">Internal Notice Board</div>
          </div>
        </div>

        {/* ----- EXIT / DELETE BUTTONS ----------------------------------- */}
        <div className="portal-header-right">
          <button className="portal-delete-btn" onClick={handleDeleteChat}>
            Delete Chat
          </button>
          <button className="portal-exit-btn" onClick={handleExit}>
            Exit
          </button>
        </div>
      </div>

      {/* ----- MESSAGE THREAD -------------------------------------------- */}
      <div className="portal-body">
        <div className="portal-thread" ref={threadRef}>
          {messages.length === 0 ? (
            <div className="portal-empty">
              <div className="portal-empty-icon">📋</div>
              <span>No notices yet. Send one below.</span>
            </div>
          ) : (
            messages.map((msg, i) => {
              const isMine = msg.sender === displayName;
              return (
                <div
                  key={i}
                  className={`bubble-row ${isMine ? 'mine' : 'theirs'}`}
                >
                  {/* If it’s NOT the local user, show the sender name */}
                  {!isMine && (
                    <span className="bubble-sender">{msg.sender}</span>
                  )}

                  {/* ---------- IMAGE (if present) ---------- */}
                  {msg.image && (
                    <div className="bubble-image-wrapper">
                      {/* The image is displayed *inside* the bubble */}
                      <img
                        src={msg.image}
                        alt="Uploaded attachment"
                        className="bubble-image"
                      />
                    </div>
                  )}

                  {/* ---------- TEXT (if present) ---------- */}
                  {msg.text && (
                    <div className={`bubble ${isMine ? 'mine' : 'theirs'}`}>
                      {msg.text}
                    </div>
                  )}

                  <span className="bubble-time">{formatTime(msg.ts)}</span>
                </div>
              );
            })
          )}
        </div>

        {/* ----- INPUT BAR ----------------------------------------------- */}
        <div className="portal-input-bar">
          {/* Text area */}
          <textarea
            className="portal-text-input"
            placeholder="Type a notice…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />

          {/* Attachment button (paper‑clip icon) */}
          <label
            htmlFor="file-uploader"
            className={`portal-attach-btn ${uploading ? 'disabled' : ''}`}
            title="Attach image"
          >
            {/* Simple paper‑clip SVG */}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M21 15V6a2 2 0 0 0-2-2h-9l-5 5v4" />
              <line x1="21" y1="21" x2="3" y2="3" />
            </svg>
          </label>

          {/* Hidden file input – triggers when you click the label above */}
          <input
            id="file-uploader"
            type="file"
            accept="image/*"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleImageUpload}
          />

          {/* Send button */}
          <button
            className="portal-send-btn"
            onClick={sendMessage}
            disabled={!text.trim() || sending}
            aria-label="Send"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}