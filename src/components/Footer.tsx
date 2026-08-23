'use client';

interface FooterProps {
  onErpClick: () => void;
}

export default function Footer({ onErpClick }: FooterProps) {
  return (
    <footer className="footer" id="contact">
      <div className="footer-inner">
        <div className="footer-top">
          {/* Col 1 — Brand + Contact */}
          <div>
            <div className="footer-brand-logo">
              <div className="footer-seal">
                <span className="footer-seal-text">PU</span>
                <span className="footer-seal-sub">EST.</span>
              </div>
              <span className="footer-brand-name">Parul University</span>
            </div>
            <p className="footer-brand-desc">
              A leading private university in Gujarat committed to excellence in education,
              research, and community development. NAAC A++ accredited since 2022.
            </p>
            <div className="footer-contact-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <span>Waghodia Road, Vadodara, Gujarat — 391760, India</span>
            </div>
            <div className="footer-contact-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 8.81a19.79 19.79 0 01-3.07-8.69A2 2 0 012 .18h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.13a16 16 0 006.29 6.29l1.21-1.21a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 15.81v1.11z"/>
              </svg>
              <span>+91 265-2900000 &nbsp;|&nbsp; 1800-123-7788</span>
            </div>
            <div className="footer-contact-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
              </svg>
              <span>info@paruluniversity.ac.in</span>
            </div>
          </div>

          {/* Col 2 — Quick Links */}
          <div>
            <div className="footer-col-title">Quick Links</div>
            <ul className="footer-links">
              <li><a href="#">About Us</a></li>
              <li><a href="#">Admissions</a></li>
              <li><a href="#">Research &amp; Innovation</a></li>
              <li><a href="#">Events &amp; News</a></li>
              <li><a href="#">International Students</a></li>
              <li><a href="#">Accreditations</a></li>
            </ul>
          </div>

          {/* Col 3 — Resources */}
          <div>
            <div className="footer-col-title">Resources</div>
            <ul className="footer-links">
              <li><a href="#">Central Library</a></li>
              <li><a href="#">E-Journals &amp; Databases</a></li>
              <li><a href="#">Academic Calendar</a></li>
              <li><a href="#">Examination Results</a></li>
              <li><a href="#">NIRF Rankings</a></li>
              <li><a href="#">Annual Reports</a></li>
            </ul>
          </div>

          {/* Col 4 — Student Services */}
          <div>
            <div className="footer-col-title">Student Services</div>
            <ul className="footer-links">
              <li><a href="#">Hostel &amp; Accommodation</a></li>
              <li><a href="#">Transport Facility</a></li>
              <li><a href="#">Sports &amp; Recreation</a></li>
              <li><a href="#">Grievance Cell</a></li>
              <li><a href="#">Scholarships &amp; Fee Waiver</a></li>
              <li>
                <button className="footer-link-btn" onClick={onErpClick}>
                  Student ERP Login
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Parul University. All rights reserved.</span>
          <div className="footer-bottom-links">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Use</a>
            <a href="#">Sitemap</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
