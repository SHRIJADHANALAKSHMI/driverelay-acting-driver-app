import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, MapPin, Navigation, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import type { BookingDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatINR, timeAgo } from '../../lib/format';

export function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: BookingDTO[] }>('/bookings');
      setBookings(res.data.data);
    } catch {
      setError('Failed to load your bookings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (isLoading) return <LoadingState label="Loading your bookings…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Bookings</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>Every trip you've booked with DriveRelay.</p>

      {bookings.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<CalendarPlus size={26} />}
              title="No bookings yet"
              text="Your upcoming driver bookings will appear here."
              action={<Link to="/dashboard/book" className="btn btn-primary btn-sm">Book a driver</Link>}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {bookings.map((b) => (
            <div key={b.id} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <div>
                    <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                      {b.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}
                    </p>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>{b.id.slice(0, 8).toUpperCase()} · {timeAgo(b.createdAt)}</p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', marginBottom: 'var(--space-1)' }}>
                      <MapPin size={14} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                      <span className="text-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.pickupAddress}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                      <Navigation size={14} style={{ color: 'var(--color-danger)', flexShrink: 0 }} />
                      <span className="text-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.destinationAddress}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div className="text-sm">
                    {b.vehicleLabel && <span className="text-xs text-muted">{b.vehicleLabel}</span>}
                    {b.estimatedPrice ? (
                      <span style={{ fontWeight: 'var(--font-bold)', marginLeft: 'var(--space-3)' }}>{formatINR(b.estimatedPrice)}</span>
                    ) : null}
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    {['REQUESTED', 'SEARCHING_DRIVER'].includes(b.status) && (
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--color-danger)' }}
                        onClick={async () => {
                          if (!window.confirm('Cancel this booking?')) return;
                          try {
                            await api.post(`/bookings/${b.id}/cancel`, { reason: 'Cancelled from bookings page' });
                            load();
                          } catch {
                            window.alert('Could not cancel the booking.');
                          }
                        }}
                      >
                        Cancel
                      </button>
                    )}
                    {['DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'DRIVER_ARRIVED', 'TRIP_STARTED', 'TRIP_IN_PROGRESS', 'DESTINATION_REACHED', 'INSPECTION_PENDING', 'INSPECTION_COMPLETED', 'HANDOVER_PENDING', 'VEHICLE_HANDED_OVER', 'FINAL_INSPECTION_PENDING', 'FINAL_INSPECTION_COMPLETED'].includes(b.status) && (
                      <Link to="/dashboard/trip" className="btn btn-secondary btn-sm">
                        Track <ChevronRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
