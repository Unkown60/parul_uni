'use client';
import { useState } from 'react';

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="navbar">
      <div className="navbar-inner" style={{ position: 'relative' }}>
        <a href="#" className="navbar-brand">
          <div className="navbar-seal">
            <span className="navbar-seal-text">PU</span>
            <span className="navbar-seal-sub">EST. 2009</span>
          </div>
          <div className="navbar-name">
            <span className="navbar-name-main">Parul University</span>
            <span className="navbar-name-sub">Vadodara, Gujarat</span>
          </div>
        </a>

        <ul className={`navbar-nav${open ? ' open' : ''}`}>
          <li><a href="#" className="active">Home</a></li>
          <li><a href="#academics">Academics</a></li>
          <li><a href="#faculties">Faculties</a></li>
          <li><a href="#placements">Placements</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>

        <button
          className="navbar-burger"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </nav>
  );
}
