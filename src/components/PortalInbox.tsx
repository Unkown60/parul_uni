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
  text?: string;    // optional – a message can be image-only
  image?: string;   // public S3 URL returned by the upload endpoint
  ts: number;
}

interface PortalInboxProps {
  displayName: string;
  onExit: () => void;
}

/* ----------  CONFIGURATION ---------- */
const INACTIVITY_MS = 300_000; // 5 minutes → auto-lock
/* ------------------------------------ */

function formatTime(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ----------  LOGOUT HELPER ---------- */
async function logoutSession() {
  try {
    await fetch('/api/auth', { method: 'DELETE', keepalive: true });
  } catch {
    // ignore – best-effort cleanup
  }
}

/* ----------  COMPONENT ---------- */
export default function PortalInbox({ displayName, onExit }: PortalInboxProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [, forceRender] = useState(0); // ticks every 30 s to refresh timestamps

  /* ----------  SCROLL TO BOTTOM ---------- */
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages]);

  /* ----------  RELATIVE-TIME REFRESH ---------- */
  useEffect(() => {
    const id = setInterval(() => forceRender((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  /* ----------  LOGOUT – hoisted so hooks below can reference it ---------- */
  const handleExit = useCallback(async () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = null;
    await logoutSession();
    onExit();
  }, [onExit]);

  /* ----------  INACTIVITY TIMER ---------- */
  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      handleExit();
    }, INACTIVITY_MS);
  }, [handleExit]);

  const clearInactivityTimer = () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = null;
  };

  // Start timer on mount, clear on unmount
  useEffect(() => {
    resetInactivityTimer();
    return () => clearInactivityTimer();
  }, [resetInactivityTimer]);

  // Any user interaction resets the timer
  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    const handler = () => resetInactivityTimer();
    events.forEach((ev) => window.addEventListener(ev, handler, { passive: true }));
    return () => events.forEach((ev) => window.removeEventListener(ev, handler));
  }, [resetInactivityTimer]);

  /* ----------  PAGE VISIBILITY (tab-hide / phone-lock) ---------- */
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) handleExit();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [handleExit]);

  /* ----------  PAGEHIDE (best-effort logout on close/navigate) ---------- */
  useEffect(() => {
    const onPageHide = () => {
      fetch('/api/auth', { method: 'DELETE', keepalive: true }).catch(() => {});
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  /* ----------  POLL MESSAGES (every 2 s) ---------- */
  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const res = await fetch('/api/messages');
        if (res.status === 401) {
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

    poll(); // initial load
    const id = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [onExit]);

  /* ----------  DELETE CHAT ---------- */
  async function handleDeleteChat() {
    if (!confirm('Delete the entire chat history? This cannot be undone.')) return;
    clearInactivityTimer();
    try {
      await fetch('/api/messages', { method: 'DELETE' });
    } catch {
      // best-effort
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

  /* ----------  IMAGE UPLOAD ---------- */
  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // STEP 1 – get presigned URLs from backend
      console.log('[upload] step 1: getting presigned URL for', file.name, file.type);
      const presignRes = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, filetype: file.type }),
      });
      if (!presignRes.ok) {
        const txt = await presignRes.text();
        throw new Error(`step1 failed ${presignRes.status}: ${txt}`);
      }
      const { uploadUrl, fileUrl, fileKey } = await presignRes.json();
      console.log('[upload] step 1 OK – fileKey:', fileKey);
      console.log('[upload] fileUrl:', fileUrl);

      // STEP 2 – PUT file directly to S3
      console.log('[upload] step 2: PUT to S3');
      const s3Res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!s3Res.ok) {
        const txt = await s3Res.text();
        throw new Error(`step2 S3 PUT failed ${s3Res.status}: ${txt}`);
      }
      console.log('[upload] step 2 OK – uploaded to S3');

      // STEP 3 – save message in Redis
      console.log('[upload] step 3: saving message');
      const msgRes = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: displayName, image: fileUrl, imageKey: fileKey }),
      });
      if (!msgRes.ok) {
        const txt = await msgRes.text();
        throw new Error(`step3 message save failed ${msgRes.status}: ${txt}`);
      }
      const { data } = await msgRes.json();
      console.log('[upload] step 3 OK – message saved, total messages:', data?.length);
      setMessages(data ?? []);
    } catch (err) {
      console.error('[upload] FAILED:', err);
      alert(`Upload failed:\n${err}`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  /* ----------  RENDER ---------- */
  return (
    <div className="portal-wrap">
      {/* HEADER */}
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

        <div className="portal-header-right">
          <button className="portal-delete-btn" onClick={handleDeleteChat}>
            Delete Chat
          </button>
          <button className="portal-exit-btn" onClick={handleExit}>
            Exit
          </button>
        </div>
      </div>

      {/* BODY */}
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
                  {/* Sender name – only shown for others */}
                  {!isMine && (
                    <span className="bubble-sender">{msg.sender}</span>
                  )}

                  {/* Image bubble – image rendered inside the coloured bubble */}
                  {msg.image && (
                    <div className={`bubble bubble-image-bubble ${isMine ? 'mine' : 'theirs'}`}>
                      <img
                        src={msg.image}
                        alt="Uploaded attachment"
                        className="bubble-image"
                      />
                      {/* Optional caption if text was also provided */}
                      {msg.text && (
                        <p className="bubble-image-caption">{msg.text}</p>
                      )}
                    </div>
                  )}

                  {/* Text-only bubble */}
                  {!msg.image && msg.text && (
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

        {/* INPUT BAR */}
        <div className="portal-input-bar">
          <textarea
            className="portal-text-input"
            placeholder="Type a notice…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />

          {/* Paperclip / upload button */}
          <label
            htmlFor="file-uploader"
            className={`portal-attach-btn ${uploading ? 'uploading' : ''}`}
            title={uploading ? 'Uploading…' : 'Attach image'}
          >
            {uploading ? (
              /* Spinning loader */
              <svg
                width="18" height="18" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5"
                className="spin"
              >
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
            ) : (
              /* Real paperclip icon */
              <svg
                width="18" height="18" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5"
              >
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            )}
          </label>

          {/* Hidden file input */}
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
              width="18" height="18" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2.5"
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