import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <>
      {/* Hero */}
      <section
        style={{
          padding: 'var(--space-24) 0 var(--space-20)',
          backgroundColor: 'var(--color-white)',
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-16)',
              alignItems: 'center',
            }}
          >
            <div>
              <p
                className="text-sm"
                style={{
                  color: 'var(--color-accent)',
                  fontWeight: 'var(--font-semibold)',
                  marginBottom: 'var(--space-4)',
                  letterSpacing: '0.05em',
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
                }}
              >
                Hand over the keys.
                <br />
                <span style={{ color: 'var(--color-accent)' }}>Keep control.</span>
              </h1>
              <p
                style={{
                  fontSize: 'var(--text-lg)',
                  color: 'var(--color-text-secondary)',
                  maxWidth: '480px',
                  marginBottom: 'var(--space-8)',
                  lineHeight: 'var(--leading-relaxed)',
                }}
              >
                Hire verified drivers for your own vehicle. AI-powered vehicle inspection, live GPS
                tracking, and complete trip reports — every time.
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                <Link to="/register" className="btn btn-primary btn-lg" id="hero-cta">
                  Book a Driver
                </Link>
                <Link to="/how-it-works" className="btn btn-secondary btn-lg" id="hero-learn-more">
                  How It Works
                </Link>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--gray-100)',
                borderRadius: 'var(--radius-xl)',
                height: '420px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--color-border)',
              }}
            >
              <p className="text-muted text-sm">Vehicle + driver hero image</p>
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

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 'var(--space-6)',
            }}
          >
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
                      width: '40px',
                      height: '40px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--color-accent-light)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 'var(--space-4)',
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-8)',
            }}
          >
            {/* Vehicle Delivery */}
            <div
              className="card"
              style={{ border: '1px solid var(--color-border)' }}
            >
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
            <div
              className="card"
              style={{ border: '1px solid var(--color-border)' }}
            >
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

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: 'var(--space-4)',
            }}
          >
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
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--color-accent)',
                    color: 'var(--color-white)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto var(--space-4)',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 'var(--font-bold)',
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
