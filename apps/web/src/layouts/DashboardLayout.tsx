import { Outlet, Link, useLocation } from 'react-router-dom';

interface DashboardLayoutProps {
  role: 'customer' | 'driver' | 'admin';
}

const customerLinks = [
  { to: '/dashboard', label: 'Home', icon: '⌂' },
  { to: '/dashboard/book', label: 'Book Driver', icon: '⊕' },
  { to: '/dashboard/vehicles', label: 'Vehicles', icon: '◎' },
  { to: '/dashboard/trip', label: 'Current Trip', icon: '▸' },
  { to: '/dashboard/bookings', label: 'Bookings', icon: '☰' },
  { to: '/dashboard/reports', label: 'Reports', icon: '◫' },
  { to: '/dashboard/notifications', label: 'Notifications', icon: '⬡' },
  { to: '/dashboard/profile', label: 'Profile', icon: '○' },
  { to: '/dashboard/support', label: 'Support', icon: '?' },
];

const driverLinks = [
  { to: '/driver', label: 'Home', icon: '⌂' },
  { to: '/driver/availability', label: 'Availability', icon: '◉' },
  { to: '/driver/requests', label: 'Job Requests', icon: '⊕' },
  { to: '/driver/trip', label: 'Current Trip', icon: '▸' },
  { to: '/driver/history', label: 'Trip History', icon: '☰' },
  { to: '/driver/earnings', label: 'Earnings', icon: '₹' },
  { to: '/driver/verification', label: 'Verification', icon: '✓' },
  { to: '/driver/performance', label: 'Performance', icon: '◫' },
  { to: '/driver/profile', label: 'Profile', icon: '○' },
  { to: '/driver/support', label: 'Support', icon: '?' },
];

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: '⌂' },
  { to: '/admin/live-trips', label: 'Live Trips', icon: '◎' },
  { to: '/admin/dispatch', label: 'Dispatch', icon: '⊕' },
  { to: '/admin/drivers', label: 'Drivers', icon: '○' },
  { to: '/admin/users', label: 'Users', icon: '○' },
  { to: '/admin/vehicles', label: 'Vehicles', icon: '◎' },
  { to: '/admin/inspections', label: 'Inspections', icon: '◫' },
  { to: '/admin/ai-findings', label: 'AI Findings', icon: '⬡' },
  { to: '/admin/reports', label: 'Reports', icon: '◫' },
  { to: '/admin/disputes', label: 'Disputes', icon: '!' },
  { to: '/admin/analytics', label: 'Analytics', icon: '◫' },
  { to: '/admin/settings', label: 'Settings', icon: '⚙' },
];

const linkSets = {
  customer: customerLinks,
  driver: driverLinks,
  admin: adminLinks,
};

const roleLabels = {
  customer: 'Customer',
  driver: 'Driver',
  admin: 'Admin',
};

export function DashboardLayout({ role }: DashboardLayoutProps) {
  const location = useLocation();
  const links = linkSets[role];

  return (
    <div className="dashboard">
      <aside className="sidebar" role="navigation" aria-label={`${roleLabels[role]} navigation`}>
        <div className="sidebar-brand">
          <Link to="/" className="nav-logo" id="sidebar-logo">
            Drive<span>Relay</span>
          </Link>
          <p className="text-xs text-muted" style={{ marginTop: 'var(--space-1)' }}>
            {roleLabels[role]} Dashboard
          </p>
        </div>

        <ul className="sidebar-nav">
          {links.map((link) => (
            <li key={link.to} className="sidebar-item">
              <Link
                to={link.to}
                className={`sidebar-link ${location.pathname === link.to ? 'active' : ''}`}
                id={`sidebar-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <span style={{ width: '20px', textAlign: 'center', opacity: 0.7 }}>
                  {link.icon}
                </span>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: 'var(--space-4) var(--space-6)',
            borderTop: '1px solid var(--color-border-light)',
          }}
        >
          <Link to="/" className="btn btn-ghost btn-sm" style={{ width: '100%' }}>
            ← Back to site
          </Link>
        </div>
      </aside>

      <div className="main-content">
        <Outlet />
      </div>
    </div>
  );
}
