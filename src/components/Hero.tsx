'use client';

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-deco hero-deco-1" />
      <div className="hero-deco hero-deco-2" />
      <div className="hero-inner">
        <div className="hero-badge">
          <span className="hero-badge-dot" />
          NAAC A++ Accredited — India&apos;s Premier Private University
        </div>
        <h1 className="hero-title">
          Empowering Minds,<br />
          <em>Transforming Futures</em>
        </h1>
        <p className="hero-sub">
          With over 400 academic programs, world-class faculty, and a sprawling 150-acre campus in
          Vadodara, Parul University equips students with the knowledge, skills, and values to lead
          in a rapidly changing world.
        </p>
        <div className="hero-actions">
          <a href="#faculties" className="btn-primary">
            Explore Programs
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </a>
          <a href="#" className="btn-outline">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            Virtual Campus Tour
          </a>
        </div>
      </div>
    </section>
  );
}
