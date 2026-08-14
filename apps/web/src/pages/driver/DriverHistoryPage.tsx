import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Navigation, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import type { BookingDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatINR, formatDateTime } from '../../lib/format';

export function DriverHistoryPage() {
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: BookingDTO[] }>('/bookings/active/history')
      .then((res) => setBookings(res.data.data))
      .catch(() => setError('Failed to load your trip history.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading trip history…" />;
  if (error) return <ErrorState message={error} />;

  // Filter to completed/assigned bookings for display
  const history = bookings.filter((b) => !['REQUESTED', 'SEARCHING_DRIVER'].includes(b.status));

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Trip History</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>Trips you've completed or been assigned to.</p>

      {history.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<Clock size={26} />}
              title="No trips yet"
              text="Trips you complete will appear here with earnings and reports."
              action={<Link to="/driver/availability" className="btn btn-primary btn-sm">Go online</Link>}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {history.map((b) => (
            <div key={b.id} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <div>
                    <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                      {b.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}
                    </p>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>{b.id.slice(0, 8).toUpperCase()} · {formatDateTime(b.createdAt)}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div style={{ display: 'grid', gap: 'var(--space-1)', marginBottom: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <MapPin size={14} style={{ color: 'var(--color-accent)' }} />
                    <span className="text-sm">{b.pickupAddress}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <Navigation size={14} style={{ color: 'var(--color-danger)' }} />
                    <span className="text-sm">{b.destinationAddress}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 'var(--font-bold)' }}>{formatINR(b.estimatedPrice)}</span>
                  {b.status === 'TRIP_COMPLETED' && (
                    <Link to="/driver/reports" className="btn btn-ghost btn-sm">Report <ChevronRight size={14} /></Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
