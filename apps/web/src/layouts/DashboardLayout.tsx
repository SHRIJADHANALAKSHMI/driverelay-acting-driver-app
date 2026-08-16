import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Home, Car, CalendarPlus, Route, List, FileText, User, LifeBuoy, Bell, Circle, Wallet, BadgeCheck, TrendingUp, LayoutDashboard, Radio, Navigation, Users, Settings, BarChart3, AlertTriangle, Camera, Sparkles, ArrowLeft } from 'lucide-react';
import { MobileHeader } from '../components/MobileHeader';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../contexts/AuthContext';

interface DashboardLayoutProps {
  role: 'customer' | 'driver' | 'admin';
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
}

const customerLinks: NavItem[] = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/dashboard/book', label: 'Book a Driver', icon: CalendarPlus },
  { to: '/dashboard/vehicles', label: 'My Vehicles', icon: Car },
  { to: '/dashboard/trip', label: 'Current Trip', icon: Route },
  { to: '/dashboard/bookings', label: 'Bookings', icon: List },
  { to: '/dashboard/reports', label: 'Trip Reports', icon: FileText },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/support', label: 'Support', icon: LifeBuoy },
];

const driverLinks: NavItem[] = [
  { to: '/driver', label: 'Dashboard', icon: Home },
  { to: '/driver/availability', label: 'Availability', icon: Circle },
  { to: '/driver/requests', label: 'New Requests', icon: Bell },
  { to: '/driver/trip', label: 'Current Trip', icon: Route },
  { to: '/driver/history', label: 'Trip History', icon: List },
  { to: '/driver/earnings', label: 'Earnings', icon: Wallet },
  { to: '/driver/verification', label: 'Verification', icon: BadgeCheck },
  { to: '/driver/performance', label: 'Performance', icon: TrendingUp },
  { to: '/driver/profile', label: 'Profile', icon: User },
  { to: '/driver/support', label: 'Support', icon: LifeBuoy },
];

const adminLinks: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/live-trips', label: 'Live Trips', icon: Radio },
  { to: '/admin/dispatch', label: 'Dispatch', icon: Navigation },
  { to: '/admin/drivers', label: 'Drivers', icon: Users },
  { to: '/admin/users', label: 'Users', icon: User },
  { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
  { to: '/admin/inspections', label: 'Inspections', icon: Camera },
  { to: '/admin/ai-findings', label: 'AI Findings', icon: Sparkles },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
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
} as const;

const pageTitles: Record<string, string> = {
  '/dashboard': 'Home',
  '/dashboard/book': 'Book a Driver',
  '/dashboard/vehicles': 'My Vehicles',
  '/dashboard/trip': 'Current Trip',
  '/dashboard/bookings': 'Bookings',
  '/dashboard/reports': 'Trip Reports',
  '/dashboard/notifications': 'Notifications',
  '/dashboard/profile': 'Profile',
  '/dashboard/support': 'Support',
  '/driver': 'Dashboard',
  '/driver/availability': 'Availability',
  '/driver/requests': 'New Requests',
  '/driver/trip': 'Current Trip',
  '/driver/history': 'Trip History',
  '/driver/earnings': 'Earnings',
  '/driver/verification': 'Verification',
  '/driver/performance': 'Performance',
  '/driver/profile': 'Profile',
  '/driver/support': 'Support',
  '/driver/notifications': 'Notifications',
  '/admin': 'Overview',
};

export function DashboardLayout({ role }: DashboardLayoutProps) {
  const location = useLocation();
  const { user } = useAuth();
  const links = linkSets[role];
  const currentTitle = pageTitles[location.pathname] ?? 'DriveRelay';
  const isRoot = location.pathname === '/dashboard' || location.pathname === '/driver' || location.pathname === '/admin';
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile drawer whenever the route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <div className="app-shell" data-persona={role}>
      {/* Mobile sticky header with menu toggle */}
      <MobileHeader
        title={currentTitle}
        showBack={!isRoot}
        support={role !== 'admin'}
        notifications={role !== 'admin'}
        onMenuToggle={() => setMenuOpen((v) => !v)}
        menuOpen={menuOpen}
      />

      {/* Mobile nav drawer — full link set for every role */}
      <nav
        id="mobile-nav-drawer"
        className={`drawer-nav ${menuOpen ? 'open' : ''}`}
        aria-label={`${roleLabels[role]} mobile navigation`}
        aria-hidden={!menuOpen}
      >
        {links.map((link) => {
          const active = location.pathname === link.to || (link.to !== '/dashboard' && link.to !== '/driver' && link.to !== '/admin' && location.pathname.startsWith(link.to));
          return (
            <Link
              key={link.to}
              to={link.to}
              className={`drawer-link ${active ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <link.icon size={18} strokeWidth={2} style={{ opacity: 0.8, flexShrink: 0 }} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="dashboard">
        {/* Desktop sidebar */}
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
                  <link.icon size={18} strokeWidth={2} style={{ opacity: 0.75, flexShrink: 0 }} />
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
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <div className="text-xs" style={{ marginBottom: 'var(--space-2)', paddingLeft: 'var(--space-2)', color: '#64748b' }}>
              Signed in as {user?.firstName} {user?.lastName}
            </div>
            <Link
              to="/"
              className="btn btn-sm"
              style={{
                width: '100%',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                color: '#cbd5e1',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)')}
            >
              <ArrowLeft size={14} /> Back to site
            </Link>
          </div>
        </aside>

        {/* Content */}
        <main className="main-content">
          <div className="app-shell-main" style={{ maxWidth: role === 'admin' ? '1400px' : undefined }}>
            <Outlet />
          </div>
        </main>
      </div>

      {/* Floating bottom nav (mobile) */}
      <BottomNav role={role} />
    </div>
  );
}
