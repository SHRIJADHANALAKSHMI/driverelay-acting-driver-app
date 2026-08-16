import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, LifeBuoy, Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';

interface MobileHeaderProps {
  title?: string;
  showBack?: boolean;
  support?: boolean;
  notifications?: boolean;
  onMenuToggle?: () => void;
  menuOpen?: boolean;
}

/**
 * Sticky mobile header — DriveRelay adaptation of the ResQNow MobileAppHeader.
 * Logo + back button on nested flows + notifications / support actions.
 */
export function MobileHeader({ title, showBack, support, notifications = true, onMenuToggle, menuOpen }: MobileHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    api
      .get<{ data: { unread: number } }>('/notifications/unread-count')
      .then((res) => {
        if (!cancelled) setUnread(res.data.data?.unread ?? 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, location.pathname]);

  const isRoot = location.pathname === '/dashboard' || location.pathname === '/driver';

  return (
    <header className="mobile-header mobile-only" role="banner">
      <div className="mobile-header-inner">
        <div className="mobile-header-left">
          {onMenuToggle && (
            <button
              type="button"
              className="icon-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={onMenuToggle}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
          {showBack && !isRoot ? (
            <button
              type="button"
              className="icon-btn"
              aria-label="Go back"
              onClick={() => {
                if (window.history.length > 1) navigate(-1);
                else navigate('/dashboard');
              }}
            >
              <ArrowLeft size={22} />
            </button>
          ) : !onMenuToggle ? (
            <Link to="/" className="nav-logo" aria-label="DriveRelay home">
              Drive<span>Relay</span>
            </Link>
          ) : null}
          {title && <span className="mobile-header-title">{title}</span>}
        </div>

        <div className="mobile-header-actions">
          {support && (
            <Link
              to={location.pathname.startsWith('/driver') ? '/driver/support' : '/dashboard/support'}
              className="icon-btn"
              aria-label="Support"
            >
              <LifeBuoy size={22} />
            </Link>
          )}
          {isAuthenticated && notifications && (
            <Link
              to={location.pathname.startsWith('/driver') ? '/driver/notifications' : '/dashboard/notifications'}
              className="icon-btn"
              aria-label="Notifications"
            >
              <Bell size={22} />
              {unread > 0 && <span className="icon-btn-badge">{unread > 9 ? '9+' : unread}</span>}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
