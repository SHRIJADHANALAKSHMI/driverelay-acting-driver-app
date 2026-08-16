import { useEffect, useState } from 'react';
import { Radio } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { TripMap } from '../../components/TripMap';
import { timeAgo } from '../../lib/format';

interface LiveTrip {
  id: string;
  status: string;
  tripType: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  driverId: string | null;
  driverName: string | null;
  driverLat: number | null;
  driverLng: number | null;
  startedAt: string | null;
  updatedAt: string;
}

export function AdminLiveTripsPage() {
  const [trips, setTrips] = useState<LiveTrip[]>([]);
  const [selected, setSelected] = useState<LiveTrip | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: LiveTrip[] }>('/admin/trips/live');
      setTrips(res.data.data);
      setSelected((prev) => prev ?? res.data.data[0] ?? null);
    } catch {
      setError('Failed to load live trips.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) return <LoadingState label="Loading live trips…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Radio size={22} style={{ color: 'var(--color-accent)' }} /> Live Trips
        </h1>
        <p className="page-subtitle">Fleet-wide trip monitoring.</p>
      </div>

      {trips.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState title="No active trips" text="Live trips with driver locations will appear here." />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 'var(--space-6)', alignItems: 'start' }}>
          {/* List */}
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {trips.map((t) => (
              <button
                key={t.id}
                className="card"
                style={{ textAlign: 'left', padding: 'var(--space-4) var(--space-5)', cursor: 'pointer', border: selected?.id === t.id ? '1px solid var(--color-accent)' : '1px solid var(--color-border)', backgroundColor: selected?.id === t.id ? 'var(--color-accent-light)' : '#fff' }}
                onClick={() => setSelected(t)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                    {t.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'} · {t.driverName ?? 'Unassigned'}
                  </p>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-xs text-muted" style={{ margin: 0 }}>
                  {t.pickupAddress} → {t.destinationAddress}
                </p>
                <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>Updated {timeAgo(t.updatedAt)}</p>
              </button>
            ))}
          </div>

          {/* Map */}
          {selected && (
            <div style={{ position: 'sticky', top: 'var(--space-6)', display: 'grid', gap: 'var(--space-3)' }}>
              <TripMap
                pickup={{ lat: selected.pickupLat, lng: selected.pickupLng }}
                destination={{ lat: selected.destinationLat, lng: selected.destinationLng }}
                driver={selected.driverLat && selected.driverLng ? { lat: selected.driverLat, lng: selected.driverLng } : undefined}
                height={380}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>Booking #{selected.id.slice(0, 8)}</span>
                <a href={`/admin/bookings/${selected.id}`} className="btn btn-primary btn-sm">
                  Manage & Overrides →
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
