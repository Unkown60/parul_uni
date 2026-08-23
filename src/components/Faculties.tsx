'use client';

const faculties = [
  {
    icon: '⚙️',
    title: 'Engineering & Technology',
    desc:
      'Offering B.Tech, M.Tech, and Ph.D. programs across 15 specializations including Computer Science, AI & ML, Civil, Mechanical, and Electronics Engineering.',
  },
  {
    icon: '🎨',
    title: 'Design',
    desc:
      'A cutting-edge institute for B.Des and M.Des programs in Communication Design, Product Design, and Interior Architecture, nurtured by industry practitioners.',
  },
  {
    icon: '🩺',
    title: 'Medicine & Ayurveda',
    desc:
      'One of Gujarat\u2019s leading medical institutions offering MBBS, BAMS, BDS, and postgraduate medical programs with state-of-the-art clinical training facilities.',
  },
];

export default function Faculties() {
  return (
    <section className="section" id="faculties">
      <div className="section-inner">
        <div className="section-header">
          <span className="section-tag">Schools & Institutes</span>
          <h2 className="section-title">Academic Faculties</h2>
          <p className="section-desc">
            Explore our diverse schools and institutes, each offering internationally benchmarked
            programs designed to meet global industry demands.
          </p>
        </div>
        <div className="card-grid">
          {faculties.map((f) => (
            <div key={f.title} className="card">
              <div className="card-icon">{f.icon}</div>
              <h3 className="card-title">{f.title}</h3>
              <p className="card-desc">{f.desc}</p>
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
