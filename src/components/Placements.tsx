'use client';

const placements = [
  {
    icon: '💼',
    title: 'Career Services',
    desc:
      'Our dedicated Career Development Cell works year-round to connect students with top recruiters, offering resume workshops, mock interviews, and one-on-one career counselling.',
  },
  {
    icon: '🏢',
    title: 'Internships',
    desc:
      'Structured internship programs with 500+ partner companies give students real-world exposure before graduation. Paid internships guaranteed for eligible students.',
  },
  {
    icon: '🌐',
    title: 'Alumni Network',
    desc:
      'Join a thriving community of 60,000+ alumni across 40 countries. Our alumni actively mentor current students, sponsor scholarships, and facilitate referrals.',
  },
];

export default function Placements() {
  return (
    <section className="section section-alt" id="placements">
      <div className="section-inner">
        <div className="section-header">
          <span className="section-tag">Career & Industry</span>
          <h2 className="section-title">Placements & Opportunities</h2>
          <p className="section-desc">
            Parul University maintains a robust placement ecosystem with a consistent track record
            of 90%+ placement rates across programs.
          </p>
        </div>
        <div className="card-grid">
          {placements.map((p) => (
            <div key={p.title} className="card">
              <div className="card-icon">{p.icon}</div>
              <h3 className="card-title">{p.title}</h3>
              <p className="card-desc">{p.desc}</p>
              <a href="#" className="card-link">
                Learn More
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
