'use client';
import { useState, FormEvent } from 'react';

interface NameEntryProps {
  onConfirm: (name: string) => void;
}

export default function NameEntry({ onConfirm }: NameEntryProps) {
  const [name, setName] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
  }

  return (
    <div className="name-entry-overlay">
      <div className="name-entry-box">
        <div className="name-entry-icon">👤</div>
        <h2 className="name-entry-title">Welcome to the Portal</h2>
        <p className="name-entry-sub">Enter your display name to access your notices.</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="display-name" className="form-label">Display Name</label>
            <input
              id="display-name"
              type="text"
              className="form-input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              maxLength={40}
            />
          </div>
          <button type="submit" className="btn-submit" disabled={!name.trim()}>
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}
