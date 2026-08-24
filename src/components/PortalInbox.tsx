'use client';
import { useState, useEffect, useRef, useCallback } from 'react';

interface Message {
  sender: string;
  text: string;
  ts: number;
}

interface PortalInboxProps {
  displayName: string;
  onExit: () => void;
}

const INACTIVITY_MS = 300_000; // 5 minutes

function formatTime(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Silent logout on phone screen lock or tab close (saves messages, clears session)
async function logoutSession() {
  try {
    await fetch('/api/auth', { method: 'DELETE', keepalive: true });
  } catch {
    // best-effort
  }
}

export default function PortalInbox({ displayName, onExit }: PortalInboxProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [, forceRender] = useState(0); // to refresh relative timestamps

  // Scroll to bottom when messages change
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages]);

  // Refresh timestamps every 30s
  useEffect(() => {
    const id = setInterval(() => forceRender((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // ---- Logout and Lock UI (preserves chat history) ----
  const handleExit = useCallback(async () => {
    clearInactivityTimer();
    await logoutSession();
    onExit();
  }, [onExit]);

  // ---- Explicitly Delete Chat History ----
  async function handleDeleteChat() {
    if (!confirm('Are you sure you want to delete all chat history?')) return;
    clearInactivityTimer();
    try {
      await fetch('/api/messages', { method: 'DELETE' });
    } catch {
      // best-effort
    }
    onExit();
  }

  function resetInactivityTimer() {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      handleExit();
    }, INACTIVITY_MS);
  }

  function clearInactivityTimer() {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = null;
  }

  // Start inactivity timer on mount
  useEffect(() => {
    resetInactivityTimer();
    return () => clearInactivityTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Activity reset events
  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    const reset = () => resetInactivityTimer();
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    return () => events.forEach((ev) => window.removeEventListener(ev, reset));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visibility change — lock UI immediately when phone screen locks or tab minimizes
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        handleExit();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [handleExit]);

  // pagehide — best-effort logout on browser/tab close
  useEffect(() => {
    const handlePageHide = () => {
      fetch('/api/auth', { method: 'DELETE', keepalive: true }).catch(() => {});
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, []);

  // Poll messages every 2 seconds
  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const res = await fetch('/api/messages');
        if (res.status === 401) {
          // Session expired/logged out
          onExit();
          return;
        }
        if (res.ok) {
          const json = await res.json();
          if (active) setMessages(json.data ?? []);
        }
      } catch {
        // ignore network errors during poll
      }
    }

    poll();
    const id = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [onExit]);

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
        const json = await res.json();
        setMessages(json.data ?? []);
      }
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="portal-wrap">
      {/* Header */}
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

      {/* Thread */}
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
                <div key={i} className={`bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                  {!isMine && <span className="bubble-sender">{msg.sender}</span>}
                  <div className={`bubble ${isMine ? 'mine' : 'theirs'}`}>{msg.text}</div>
                  <span className="bubble-time">{formatTime(msg.ts)}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Input */}
        <div className="portal-input-bar">
          <textarea
            className="portal-text-input"
            placeholder="Type a notice…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <button
            className="portal-send-btn"
            onClick={sendMessage}
            disabled={!text.trim() || sending}
            aria-label="Send"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
