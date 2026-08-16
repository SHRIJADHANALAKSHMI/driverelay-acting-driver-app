import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Users, Car, BadgeCheck, AlertTriangle, FileText, LifeBuoy, Sparkles, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState } from '../../components/ui/PageState';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface Overview {
  totalUsers: number;
  totalDrivers: number;
  verifiedDrivers: number;
  totalVehicles: number;
  activeTrips: number;
  totalBookings: number;
  completedTrips: number;
  pendingVerifications: number;
  pendingReviews: number;
  openTickets: number;
  totalReports: number;
  readyReports: number;
}

interface LiveTrip {
  id: string;
  status: string;
  tripType: string;
  pickupAddress: string;
  destinationAddress: string;
  driverName: string | null;
  updatedAt: string;
}

export function AdminOverviewPage() {
  const [stats, setStats] = useState<Overview | null>(null);
  const [liveTrips, setLiveTrips] = useState<LiveTrip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [statsRes, tripsRes] = await Promise.all([
        api.get<{ data: Overview }>('/admin/overview'),
        api.get<{ data: LiveTrip[] }>('/admin/trips/live'),
      ]);
      setStats(statsRes.data.data);
      setLiveTrips(tripsRes.data.data);
    } catch {
      setError('Failed to load operations data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) return <LoadingState label="Loading operations…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return null;

  const cards = [
    { label: 'Active trips', value: stats.activeTrips, icon: <Activity size={20} />, to: '/admin/live-trips', color: 'var(--color-accent)' },
    { label: 'Verified drivers', value: stats.verifiedDrivers, icon: <BadgeCheck size={20} />, to: '/admin/drivers', color: 'var(--color-success)' },
    { label: 'Total users', value: stats.totalUsers, icon: <Users size={20} />, to: '/admin/users', color: 'var(--color-info)' },
    { label: 'Vehicles', value: stats.totalVehicles, icon: <Car size={20} />, to: '/admin/vehicles', color: 'var(--color-warning)' },
    { label: 'Pending verifications', value: stats.pendingVerifications, icon: <BadgeCheck size={20} />, to: '/admin/drivers', color: 'var(--color-warning)' },
    { label: 'AI reviews needed', value: stats.pendingReviews, icon: <Sparkles size={20} />, to: '/admin/ai-findings', color: 'var(--color-danger)' },
    { label: 'Open support tickets', value: stats.openTickets, icon: <LifeBuoy size={20} />, to: '/admin/support', color: 'var(--color-info)' },
    { label: 'Reports ready', value: stats.readyReports, icon: <FileText size={20} />, to: '/admin/reports', color: 'var(--color-success)' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Operations Overview</h1>
        <p className="page-subtitle">Live platform metrics.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                <span className="text-xs text-muted">{c.label}</span>
                <span style={{ color: c.color }}>{c.icon}</span>
              </div>
              <p style={{ fontSize: 'var(--text-3xl)', fontWeight: 'var(--font-bold)' }}>{c.value}</p>
            </div>
          </Link>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 'var(--space-6)' }}>
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h5 style={{ margin: 0 }}>Live Trips</h5>
            <Link to="/admin/live-trips" className="text-sm">View all <ChevronRight size={14} style={{ verticalAlign: 'middle' }} /></Link>
          </div>
          <div className="card-body">
            {liveTrips.length === 0 ? (
              <p className="text-sm text-muted" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>No active trips at the moment.</p>
            ) : (
              <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                {liveTrips.slice(0, 5).map((t) => (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <div style={{ minWidth: 0 }}>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-medium)', color: 'var(--color-text-primary)' }}>
                        {t.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'} · {t.driverName ?? 'Unassigned'}
                      </p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>{t.pickupAddress} → {t.destinationAddress}</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h5 style={{ margin: 0 }}>Pipeline</h5>
            <Link to="/admin/reports" className="text-sm">View reports <ChevronRight size={14} style={{ verticalAlign: 'middle' }} /></Link>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-sm text-muted">Total bookings</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{stats.totalBookings}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-sm text-muted">Completed trips</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{stats.completedTrips}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-sm text-muted">Total reports</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{stats.totalReports}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-sm text-muted">Ready reports</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{stats.readyReports}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border-light)', paddingTop: 'var(--space-3)' }}>
              <span className="text-sm text-muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertTriangle size={14} style={{ color: 'var(--color-warning)' }} /> Open disputes
              </span>
              <Link to="/admin/disputes" className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>Manage →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
