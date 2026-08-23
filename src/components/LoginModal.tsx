'use client';
import { useState, FormEvent } from 'react';

interface LoginModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

export default function LoginModal({ onSuccess, onClose }: LoginModalProps) {
  const [enrollmentId, setEnrollmentId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        onSuccess();
      } else {
        setError('Invalid enrollment ID or password.');
      }
    } catch {
      setError('Invalid enrollment ID or password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-label="Student ERP Sign-In">
        <div className="modal-header">
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">×</button>
          <div className="modal-seal">
            <span className="modal-seal-text">PU</span>
            <span className="modal-seal-sub">EST. 2009</span>
          </div>
          <div className="modal-title">Student ERP</div>
          <div className="modal-subtitle">Secure Sign-In</div>
        </div>

        <div className="modal-body">
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="erp-enrollment" className="form-label">Enrollment ID</label>
              <input
                id="erp-enrollment"
                type="text"
                className="form-input"
                placeholder="e.g. PU2023CS0042"
                value={enrollmentId}
                onChange={(e) => setEnrollmentId(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div className="form-group">
              <label htmlFor="erp-password" className="form-label">Password</label>
              <input
                id="erp-password"
                type="password"
                className="form-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
          <p className="modal-footer-note">
            Forgot password? Contact your department coordinator or visit the Admin Office.
          </p>
        </div>
      </div>
    </div>
  );
}
