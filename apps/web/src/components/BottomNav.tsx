import { Link, useLocation } from 'react-router-dom';
import { Home, Car, CalendarPlus, MapPin, User, Bell, Clock, Route, Radio, Navigation, Users } from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  dot?: boolean;
}

const customerItems: NavItem[] = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/dashboard/vehicles', label: 'Vehicles', icon: Car },
  { to: '/dashboard/book', label: 'Book', icon: CalendarPlus },
  { to: '/dashboard/trip', label: 'Trip', icon: Route },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
];

const driverItems: NavItem[] = [
  { to: '/driver', label: 'Home', icon: Home },
  { to: '/driver/requests', label: 'Requests', icon: Bell },
  { to: '/driver/trip', label: 'Trip', icon: MapPin },
  { to: '/driver/history', label: 'History', icon: Clock },
  { to: '/driver/profile', label: 'Profile', icon: User },
];

const adminItems: NavItem[] = [
  { to: '/admin', label: 'Home', icon: Home },
  { to: '/admin/live-trips', label: 'Live', icon: Radio },
  { to: '/admin/dispatch', label: 'Dispatch', icon: Navigation },
  { to: '/admin/drivers', label: 'Drivers', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: User },
];

const itemSets = {
  customer: customerItems,
  driver: driverItems,
  admin: adminItems,
} as const;

/**
 * Floating bottom navigation — DriveRelay adaptation of the ResQNow MobileBottomNav.
 * Customer: Home / Vehicles / Book / Trips / Profile
 * Driver:   Home / Requests / Current Trip / History / Profile
 * Admin:    Home / Live Trips / Dispatch / Drivers / Settings
 */
export function BottomNav({ role }: { role: 'customer' | 'driver' | 'admin' }) {
  const location = useLocation();
  const items = itemSets[role];

  const isActive = (to: string) => {
    if (to === '/dashboard') return location.pathname === '/dashboard';
    if (to === '/driver') return location.pathname === '/driver';
    if (to === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(to);
  };

  return (
    <nav className="bottom-nav mobile-only" aria-label="Primary">
      {items.map((item) => {
        const active = isActive(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`bottom-nav-item ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <item.icon size={22} strokeWidth={active ? 2.4 : 2} />
            <span>{item.label}</span>
            {item.dot && <span className="bottom-nav-dot" />}
          </Link>
        );
      })}
    </nav>
  );
}
