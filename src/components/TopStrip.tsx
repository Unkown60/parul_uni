'use client';

export default function TopStrip() {
  return (
    <div className="top-strip">
      <div className="top-strip-inner">
        <div className="top-strip-left">
          <div className="top-strip-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            <span>Parul University, Waghodia Road, Vadodara, Gujarat — 391760</span>
          </div>
          <div className="top-strip-divider" />
          <div className="top-strip-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 8.81a19.79 19.79 0 01-3.07-8.69A2 2 0 012 .18h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.13a16 16 0 006.29 6.29l1.21-1.21a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 15.81v1.11z"/>
            </svg>
            <span>Admission Helpline: 1800-123-7788 (Toll Free)</span>
          </div>
        </div>
        <div className="top-strip-right">
          <div className="top-strip-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 6v6l4 2"/>
            </svg>
            <span>Mon–Sat: 9:00 AM – 5:30 PM</span>
          </div>
          <div className="top-strip-divider" />
          <div className="top-strip-item">
            <span>NAAC A++ Accredited</span>
          </div>
        </div>
      </div>
    </div>
  );
}
