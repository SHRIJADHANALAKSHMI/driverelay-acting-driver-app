import { Outlet, Link, useLocation } from 'react-router-dom';

const navLinks = [
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/safety', label: 'Safety' },
  { to: '/become-a-driver', label: 'Drive With Us' },
];

export function PublicLayout() {
  const location = useLocation();

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <nav className="nav" role="navigation" aria-label="Main navigation">
        <div className="nav-inner">
          <Link to="/" className="nav-logo" id="nav-logo">
            Drive<span>Relay</span>
          </Link>

          <ul className="nav-links">
            {navLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className={`nav-link ${location.pathname === link.to ? 'active' : ''}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
            <Link to="/login" className="btn btn-ghost" id="nav-login">
              Log in
            </Link>
            <Link to="/register" className="btn btn-primary" id="nav-register">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <main id="main-content">
        <Outlet />
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--color-border)',
          padding: 'var(--space-12) 0',
          backgroundColor: 'var(--color-white)',
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 'var(--space-8)',
            }}
          >
            <div>
              <div className="nav-logo" style={{ marginBottom: 'var(--space-4)' }}>
                Drive<span>Relay</span>
              </div>
              <p className="text-sm" style={{ maxWidth: '280px' }}>
                Hand over the keys. Keep control. AI-powered verified driver and vehicle delivery
                platform.
              </p>
            </div>
            <div>
              <h6 style={{ marginBottom: 'var(--space-4)' }}>Product</h6>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <li><Link to="/how-it-works" className="text-sm">How It Works</Link></li>
                <li><Link to="/vehicle-delivery" className="text-sm">Vehicle Delivery</Link></li>
                <li><Link to="/personal-driver" className="text-sm">Personal Driver</Link></li>
                <li><Link to="/safety" className="text-sm">Safety</Link></li>
              </ul>
            </div>
            <div>
              <h6 style={{ marginBottom: 'var(--space-4)' }}>Company</h6>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <li><Link to="/about" className="text-sm">About</Link></li>
                <li><Link to="/become-a-driver" className="text-sm">Drive With Us</Link></li>
                <li><Link to="/contact" className="text-sm">Contact</Link></li>
                <li><Link to="/faq" className="text-sm">FAQ</Link></li>
              </ul>
            </div>
            <div>
              <h6 style={{ marginBottom: 'var(--space-4)' }}>Legal</h6>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <li><Link to="/privacy" className="text-sm">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-sm">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
          <div
            style={{
              marginTop: 'var(--space-12)',
              paddingTop: 'var(--space-6)',
              borderTop: '1px solid var(--color-border-light)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <p className="text-xs text-muted">© 2026 DriveRelay. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
