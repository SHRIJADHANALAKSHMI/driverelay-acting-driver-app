import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <>
      {/* Hero */}
      <section
        style={{
          padding: 'var(--space-24) 0 var(--space-20)',
          backgroundColor: 'var(--color-navy-950)',
          backgroundImage:
            'radial-gradient(ellipse 70% 55% at 75% 0%, rgba(15, 111, 111, 0.28) 0%, transparent 60%)',
          color: 'var(--color-white)',
        }}
      >
        <div className="container">
          <div className="dr-hero-grid">
            <div className="dr-hero-copy">
              <p
                className="text-sm"
                style={{
                  color: '#a5b4fc',
                  fontWeight: 'var(--font-semibold)',
                  marginBottom: 'var(--space-4)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                Verified Driver Platform
              </p>
              <h1
                style={{
                  fontSize: 'var(--text-5xl)',
                  fontWeight: 'var(--font-bold)',
                  lineHeight: 1.1,
                  marginBottom: 'var(--space-6)',
                  letterSpacing: '-0.03em',
                  color: 'var(--color-white)',
                }}
              >
                Hand over the keys.
                <br />
                <span style={{ color: '#4ec9c9' }}>Keep control.</span>
              </h1>
              <p
                style={{
                  fontSize: 'var(--text-lg)',
                  color: '#cbd5e1',
                  maxWidth: '480px',
                  marginBottom: 'var(--space-8)',
                  lineHeight: 'var(--leading-relaxed)',
                }}
              >
                Hire verified drivers for your own vehicle. AI-powered vehicle inspection, live GPS
                tracking, and complete trip reports — every time.
              </p>
              <div className="dr-hero-ctas" style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                <Link to="/register" className="btn btn-primary btn-lg" id="hero-cta">
                  Book a Driver
                </Link>
                <Link
                  to="/how-it-works"
                  className="btn btn-lg"
                  id="hero-learn-more"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    color: 'var(--color-white)',
                  }}
                >
                  How It Works
                </Link>
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              {/* Live trip tracking mockup */}
              <div
                style={{
                  borderRadius: 'var(--radius-2xl)',
                  overflow: 'hidden',
                  backgroundColor: '#fff',
                  boxShadow: '0 24px 48px -16px rgba(8,12,28,0.4), 0 6px 18px -6px rgba(8,12,28,0.3), inset 0 1px 0 rgba(255,255,255,0.9)',
                }}
              >
                {/* Map area */}
                <div
                  style={{
                    height: 260,
                    backgroundImage:
                      'linear-gradient(to right, rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.04) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                    backgroundColor: 'var(--gray-50)',
                    position: 'relative',
                  }}
                >
                  {/* Route line — updated to teal brand color */}
                  <svg viewBox="0 0 400 260" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                    <path
                      d="M 60 210 C 150 190, 200 120, 340 60"
                      stroke="#0f6f6f"
                      strokeWidth="4"
                      strokeDasharray="2 10"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.7"
                    />
                  </svg>
                  {/* Pickup pin */}
                  <div style={{ position: 'absolute', left: 40, bottom: 36, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{ width: 22, height: 22, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', backgroundColor: '#0f6f6f', border: '2px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }} />
                    <span className="text-xs" style={{ fontWeight: 'var(--font-semibold)', marginTop: 6 }}>Coimbatore</span>
                  </div>
                  {/* Destination pin */}
                  <div style={{ position: 'absolute', right: 36, top: 28, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{ width: 22, height: 22, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', backgroundColor: '#c0622e', border: '2px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }} />
                    <span className="text-xs" style={{ fontWeight: 'var(--font-semibold)', marginTop: 6 }}>Chennai</span>
                  </div>
                  {/* Driver marker */}
                  <div style={{ position: 'absolute', left: '52%', top: '52%', width: 36, height: 36, borderRadius: '50%', backgroundColor: '#fff', border: '2px solid #0f6f6f', boxShadow: '0 4px 12px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                    🚙
                  </div>
                </div>

                {/* Live trip card */}
                <div style={{ padding: 'var(--space-5)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      {/* Branded live-trip indicator using status-live radar class */}
                      <span className="badge badge-accent status-live" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span className="status-live-dot" />
                        TRIP IN PROGRESS
                      </span>
                    </div>
                    <span className="text-xs text-muted">ETA 12 min</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#0f6f6f', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>A</div>
                    <div style={{ flex: 1 }}>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>Arun Kumar</p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>Verified driver · ⭐ 4.9</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'bold' }}>Hyundai Creta</p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>TN 38 AB 4821</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating inspection card */}
              <div
                style={{
                  position: 'absolute',
                  left: -28,
                  bottom: -20,
                  backgroundColor: '#fff',
                  borderRadius: 'var(--radius-xl)',
                  padding: 'var(--space-4)',
                  boxShadow: 'var(--shadow-lg)',
                  display: 'none',
                }}
              >
                <p className="text-xs" style={{ margin: 0, fontWeight: 'var(--font-semibold)' }}>AI Inspection</p>
                <p className="text-xs text-muted" style={{ margin: 0 }}>All photos captured ✓</p>
              </div>

              <style>{`
                @keyframes pulse-dot {
                  0%, 100% { opacity: 1; }
                  50% { opacity: 0.4; }
                }
                /* Mobile-first: single column is the base, min-width scales up */
                .dr-hero-grid {
                  display: grid;
                  grid-template-columns: 1fr;
                  gap: var(--space-12);
                  align-items: center;
                }
                .dr-hero-copy { text-align: center; }
                .dr-hero-ctas { justify-content: center; }
                /* Route line color updated to teal */
                .dr-route-line { stroke: #0f6f6f; }
                .dr-pillars {
                  display: grid;
                  grid-template-columns: 1fr;
                  gap: var(--space-6);
                }
                .dr-usecases {
                  display: grid;
                  grid-template-columns: 1fr;
                  gap: var(--space-8);
                }
                .dr-steps {
                  display: grid;
                  grid-template-columns: 1fr;
                  gap: var(--space-8);
                }
                @media (min-width: 640px) {
                  .dr-pillars { grid-template-columns: repeat(2, 1fr); }
                  .dr-steps { grid-template-columns: repeat(2, 1fr); }
                }
                @media (min-width: 900px) {
                  .dr-hero-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--space-16); }
                  .dr-hero-copy { text-align: left; }
                  .dr-hero-ctas { justify-content: flex-start; }
                }
                @media (min-width: 1024px) {
                  .dr-pillars { grid-template-columns: repeat(4, 1fr); }
                  .dr-usecases { grid-template-columns: 1fr 1fr; }
                  .dr-steps { grid-template-columns: repeat(5, 1fr); }
                }
              `}</style>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Pillars */}
      <section
        className="section"
        style={{ backgroundColor: 'var(--gray-50)', borderTop: '1px solid var(--color-border)' }}
      >
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
            <h2 style={{ marginBottom: 'var(--space-3)' }}>
              The trust layer your vehicle deserves
            </h2>
            <p style={{ maxWidth: '560px', margin: '0 auto' }}>
              Every trip creates a complete chain of evidence — from driver verification to AI-powered vehicle condition reports.
            </p>
          </div>

          <div className="dr-pillars">
            {[
              {
                title: 'Verified Drivers',
                desc: 'Identity and license verification before any assignment. Only verified drivers handle your vehicle.',
              },
              {
                title: 'AI Vehicle Inspection',
                desc: 'Guided multi-angle photo inspection with AI quality validation. Before and after every trip.',
              },
              {
                title: 'Live GPS Tracking',
                desc: 'Real-time vehicle location with route intelligence. Know exactly where your vehicle is at all times.',
              },
              {
                title: 'Digital Trip Report',
                desc: 'AI-generated condition comparison, odometer verification, and route analysis for every trip.',
              },
            ].map((pillar) => (
              <div key={pillar.title} className="card">
                <div className="card-body">
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: 'var(--radius-lg)',
                      backgroundColor: 'var(--color-accent-light)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 'var(--space-4)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <span style={{ color: 'var(--color-accent)', fontWeight: 'bold' }}>✓</span>
                  </div>
                  <h4 style={{ marginBottom: 'var(--space-2)' }}>{pillar.title}</h4>
                  <p className="text-sm">{pillar.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="section" style={{ backgroundColor: 'var(--color-white)' }}>
        <div className="container">
          <div className="dr-usecases">
            {/* Vehicle Delivery */}
            <div className="card">
              <div className="card-body" style={{ padding: 'var(--space-8)' }}>
                <span className="badge badge-accent" style={{ marginBottom: 'var(--space-4)' }}>
                  Vehicle Delivery
                </span>
                <h3 style={{ marginBottom: 'var(--space-3)' }}>
                  Your vehicle, delivered to any city
                </h3>
                <p style={{ marginBottom: 'var(--space-6)' }}>
                  Flying to Chennai but need your car there? A verified driver picks up your vehicle,
                  drives it to your destination, with full inspection and tracking.
                </p>
                <div
                  style={{
                    padding: 'var(--space-4)',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--color-text-secondary)',
                    lineHeight: 1.8,
                  }}
                >
                  Coimbatore → Chennai<br />
                  507 km · ~7 hours<br />
                  Verified driver · AI inspection · GPS tracked
                </div>
              </div>
            </div>

            {/* Personal Driver */}
            <div className="card">
              <div className="card-body" style={{ padding: 'var(--space-8)' }}>
                <span className="badge badge-accent" style={{ marginBottom: 'var(--space-4)' }}>
                  Personal Driver
                </span>
                <h3 style={{ marginBottom: 'var(--space-3)' }}>
                  A trusted driver for your own car
                </h3>
                <p style={{ marginBottom: 'var(--space-6)' }}>
                  Family trip to the temple? Need a driver for the day? Get a verified temporary
                  driver for your own vehicle — no taxi needed.
                </p>
                <div
                  style={{
                    padding: 'var(--space-4)',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--color-text-secondary)',
                    lineHeight: 1.8,
                  }}
                >
                  Home → Temple → Shopping → Home<br />
                  Your vehicle · Your schedule<br />
                  Verified driver · Full trip report
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        className="section"
        style={{
          backgroundColor: 'var(--gray-50)',
          borderTop: '1px solid var(--color-border)',
        }}
      >
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
            <h2 style={{ marginBottom: 'var(--space-3)' }}>How it works</h2>
            <p style={{ maxWidth: '480px', margin: '0 auto' }}>
              From booking to report — every step is verified, tracked, and documented.
            </p>
          </div>

          <div className="dr-steps">
            {[
              { step: '01', title: 'Book', desc: 'Select your vehicle, set pickup and destination' },
              { step: '02', title: 'Inspect', desc: 'Guided AI photo inspection of your vehicle' },
              { step: '03', title: 'Handover', desc: 'Verified driver arrives, confirms handover' },
              { step: '04', title: 'Track', desc: 'Live GPS tracking, route intelligence, ETA' },
              { step: '05', title: 'Report', desc: 'AI comparison, odometer check, trip report' },
            ].map((s) => (
              <div key={s.step} style={{ textAlign: 'center' }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-white)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto var(--space-4)',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 'var(--font-bold)',
                    boxShadow: 'var(--shadow-md), inset 0 1px 0 rgba(255,255,255,0.3)',
                  }}
                >
                  {s.step}
                </div>
                <h5 style={{ marginBottom: 'var(--space-2)' }}>{s.title}</h5>
                <p className="text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section" style={{ backgroundColor: 'var(--color-white)' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: 'var(--space-4)' }}>Ready to get started?</h2>
          <p style={{ maxWidth: '480px', margin: '0 auto var(--space-8)' }}>
            Join thousands of vehicle owners who trust DriveRelay for their vehicle delivery and
            personal driver needs.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center' }}>
            <Link to="/register" className="btn btn-primary btn-lg" id="cta-register">
              Create Account
            </Link>
            <Link to="/become-a-driver" className="btn btn-secondary btn-lg" id="cta-driver">
              Become a Driver
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
