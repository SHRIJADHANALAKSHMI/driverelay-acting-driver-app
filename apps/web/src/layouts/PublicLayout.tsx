import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const navLinks = [
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/safety', label: 'Safety' },
  { to: '/become-a-driver', label: 'Drive With Us' },
  { to: '/vehicle-delivery', label: 'Vehicle Delivery' },
  { to: '/personal-driver', label: 'Personal Driver' },
];

const footerLinks = [
  { to: '/contact', label: 'Contact' },
  { to: '/faq', label: 'FAQ' },
];

export function PublicLayout() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the menu when the route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const allLinks = [...navLinks, ...footerLinks];

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <nav className="nav" role="navigation" aria-label="Main navigation">
        <div className="nav-inner">
          <button
            type="button"
            className="nav-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="public-nav-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <Link to="/" className="nav-logo nav-logo-rule" id="nav-logo">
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

          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Link to="/login" className="btn btn-ghost btn-sm nav-login" id="nav-login">
              Log in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm" id="nav-register">
              Get Started
            </Link>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        <div
          id="public-nav-menu"
          className={`nav-menu-mobile ${menuOpen ? 'open' : ''}`}
          aria-hidden={!menuOpen}
        >
          {allLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`nav-link ${location.pathname === link.to ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
          <div className="nav-cta-row">
            <Link to="/login" className="btn btn-secondary">Log in</Link>
            <Link to="/register" className="btn btn-primary">Get Started</Link>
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
          {/* Footer grid: .footer-grid class handles responsive columns
              (1-col mobile → 2-col ≥640px → 4-col ≥1024px) via explicit
              breakpoints instead of auto-fit minmax(200px, 1fr) which
              could force overflow or zero-height on narrow viewports. */}
          <div className="footer-grid">
            <div>
              <div className="nav-logo nav-logo-rule" style={{ marginBottom: 'var(--space-4)' }}>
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
