import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navigation, MapPin, Star, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatINR } from '../../lib/format';

interface DispatchItem {
  dispatchId: string;
  bookingId: string;
  status: string;
  score: number;
  scoreBreakdown: Record<string, number> | null;
  requestedAt: string;
  timeoutAt: string;
  tripType: string;
  pickupAddress: string;
  destinationAddress: string;
  estimatedPrice: number | null;
  driverId: string;
  driverName: string | null;
  driverRating: number | null;
  driverReliability: number | null;
}

export function AdminDispatchPage() {
  const [items, setItems] = useState<DispatchItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: DispatchItem[] }>('/admin/dispatch');
      setItems(res.data.data);
    } catch {
      setError('Failed to load the dispatch queue.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) return <LoadingState label="Loading dispatch queue…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  // Group by booking
  const byBooking = new Map<string, DispatchItem[]>();
  for (const item of items) {
    const list = byBooking.get(item.bookingId) ?? [];
    list.push(item);
    byBooking.set(item.bookingId, list);
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Navigation size={22} style={{ color: 'var(--color-accent)' }} /> Dispatch Console
        </h1>
        <p className="page-subtitle">Driver candidate ranking for pending bookings.</p>
      </div>

      {byBooking.size === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState icon={<Users size={26} />} title="Dispatch queue empty" text="Pending driver assignments will appear here with ranked candidates." />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
          {Array.from(byBooking.entries()).map(([bookingId, candidates]) => (
            <div key={bookingId} className="card">
              <div className="card-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  <div>
                    <h5 style={{ margin: 0 }}>Dispatch #{bookingId.slice(0, 6).toUpperCase()}</h5>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>
                      {candidates[0].tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <span className="badge badge-info"><MapPin size={10} /> {candidates[0].pickupAddress}</span>
                    {candidates[0].estimatedPrice ? (
                      <span className="badge badge-success">{formatINR(candidates[0].estimatedPrice)}</span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="card-body">
                <p className="text-sm" style={{ margin: 0, marginBottom: 'var(--space-4)' }}>
                  <MapPin size={14} style={{ verticalAlign: 'middle' }} /> {candidates[0].pickupAddress}
                  <span style={{ color: 'var(--color-text-tertiary)' }}> → </span>
                  {candidates[0].destinationAddress}
                </p>

                <p className="text-xs" style={{ fontWeight: 'var(--font-semibold)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-tertiary)', marginBottom: 'var(--space-2)' }}>
                  Top candidates
                </p>
                <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
                  {candidates.map((c, i) => (
                    <div key={c.dispatchId} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3)', backgroundColor: i === 0 ? 'var(--color-accent-light)' : 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: i === 0 ? 'var(--color-accent)' : 'var(--gray-200)', color: i === 0 ? '#fff' : 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-bold)', flexShrink: 0 }}>
                        {i + 1}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                          {c.driverName ?? 'Driver'}
                          {i === 0 && <span className="badge badge-accent" style={{ marginLeft: 'var(--space-2)' }}>Best match</span>}
                        </p>
                        <p className="text-xs text-muted" style={{ margin: 0 }}>
                          {c.driverRating ? <><Star size={10} fill="currentColor" style={{ verticalAlign: 'middle' }} /> {c.driverRating.toFixed(1)} rating · </> : ''}
                          Reliability {c.driverReliability ?? '—'}% · Dispatch score {Math.round(c.score * 100)}%
                        </p>
                      </div>
                      <Link to={`/admin/drivers?focus=${c.driverId}`} className="btn btn-ghost btn-sm">View</Link>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted" style={{ margin: 'var(--space-3) 0 0' }}>
                  Offers expire at {new Date(candidates[0].timeoutAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · {candidates.length} candidate{candidates.length > 1 ? 's' : ''} notified
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
