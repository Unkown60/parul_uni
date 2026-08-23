'use client';

const stats = [
  { num: '28,000+', label: 'Students Enrolled' },
  { num: '250+',    label: 'Faculty Members' },
  { num: 'A++',     label: 'NAAC Grade' },
  { num: '1,500+',  label: 'Recruiting Partners' },
];

export default function Stats() {
  return (
    <section className="stats">
      <div className="stats-inner">
        {stats.map((s) => (
          <div key={s.label} className="stat-item">
            <div className="stat-num">{s.num}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
