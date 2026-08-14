import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, TrendingUp, ShieldCheck, Timer, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../lib/api';
import type { DriverProfileDTO } from '@driverelay/shared';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';

export function DriverPerformancePage() {
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: DriverProfileDTO }>('/drivers/me')
      .then((res) => setProfile(res.data.data))
      .catch(() => setError('Failed to load performance.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading performance…" />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!profile) return null;

  const stats = [
    { label: 'Completed trips', value: String(profile.completedTrips), icon: <CheckCircle2 size={20} />, color: 'var(--color-success)' },
    { label: 'Rating', value: profile.rating > 0 ? profile.rating.toFixed(1) : '—', icon: <Star size={20} />, color: 'var(--color-warning)' },
    { label: 'Acceptance rate', value: `${100 - profile.cancellationRate}%`, icon: <TrendingUp size={20} />, color: 'var(--color-accent)' },
    { label: 'Experience', value: `${profile.experienceYears}y`, icon: <Timer size={20} />, color: 'var(--color-info)' },
  ];

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Performance</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
        Your driving history and reliability on DriveRelay.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        {stats.map((s) => (
          <div key={s.label} className="card">
            <div className="card-body" style={{ textAlign: 'center' }}>
              <div style={{ color: s.color, margin: '0 auto var(--space-2)', display: 'flex', justifyContent: 'center' }}>{s.icon}</div>
              <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{s.value}</p>
              <p className="text-xs text-muted" style={{ margin: 0 }}>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <ShieldCheck size={16} style={{ color: 'var(--color-success)' }} /> Reliability
          </h5>
        </div>
        <div className="card-body" style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
              <span className="text-sm">Booking acceptance</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{100 - profile.cancellationRate}%</span>
            </div>
            <div style={{ height: 8, backgroundColor: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${100 - profile.cancellationRate}%`, backgroundColor: 'var(--color-accent)' }} />
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
              <span className="text-sm">Cancellation rate</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{profile.cancellationRate}%</span>
            </div>
            <div style={{ height: 8, backgroundColor: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${profile.cancellationRate}%`, backgroundColor: profile.cancellationRate > 10 ? 'var(--color-danger)' : 'var(--color-success)' }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', paddingTop: 'var(--space-2)' }}>
            <span className="badge badge-success"><CheckCircle2 size={12} /> Verified driver</span>
            {profile.isAvailable ? (
              <span className="badge badge-accent">Currently online</span>
            ) : (
              <span className="badge badge-neutral"><XCircle size={12} /> Offline</span>
            )}
          </div>
        </div>
      </div>

      {profile.completedTrips === 0 && (
        <div className="card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="card-body">
            <EmptyState
              title="Complete trips to build your profile"
              text="Your trip history, earnings and customer ratings will appear here as you complete bookings."
              action={<Link to="/driver/availability" className="btn btn-primary btn-sm">Go online</Link>}
            />
          </div>
        </div>
      )}
    </div>
  );
}
