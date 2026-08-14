import { useEffect, useState } from 'react';
import { Wallet, TrendingUp } from 'lucide-react';
import { api } from '../../lib/api';
import type { BookingDTO, DriverProfileDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatINR, formatDateTime } from '../../lib/format';

interface Earnings {
  total: number;
  completed: number;
}

export function DriverEarningsPage() {
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<{ data: BookingDTO[] }>('/bookings/active/history'),
      api.get<{ data: DriverProfileDTO }>('/drivers/me'),
    ])
      .then(([b, p]) => {
        setBookings(b.data.data);
        setProfile(p.data.data);
      })
      .catch(() => setError('Failed to load earnings.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading earnings…" />;
  if (error) return <ErrorState message={error} />;

  const completed = bookings.filter((b) => b.status === 'TRIP_COMPLETED');
  const earnings: Earnings = {
    total: completed.reduce((sum, b) => sum + (b.finalPrice ?? b.estimatedPrice ?? 0), 0),
    completed: completed.length,
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Earnings</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>Your income from completed trips.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        <div className="card" style={{ borderLeft: '4px solid var(--color-success)' }}>
          <div className="card-body">
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Total earnings</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{formatINR(earnings.total)}</p>
            <p className="text-xs text-muted" style={{ margin: 0 }}>{earnings.completed} completed trips</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Rating</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{profile?.rating ? profile.rating.toFixed(1) : '—'}</p>
            <p className="text-xs text-muted" style={{ margin: 0 }}>Customer feedback</p>
          </div>
        </div>
      </div>

      {completed.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<Wallet size={26} />}
              title="No earnings yet"
              text="Complete trips to see your earnings here."
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {completed.map((b) => (
            <div key={b.id} className="card">
              <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minWidth: 0 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <TrendingUp size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                      {b.pickupAddress} → {b.destinationAddress}
                    </p>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>{formatDateTime(b.createdAt)}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ margin: 0, fontWeight: 'var(--font-bold)' }}>{formatINR(b.finalPrice ?? b.estimatedPrice)}</p>
                  <StatusBadge status={b.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
