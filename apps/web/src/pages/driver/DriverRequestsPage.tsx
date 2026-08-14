import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, Loader2, Bell } from 'lucide-react';
import { api } from '../../lib/api';
import type { DispatchRequestDTO, DriverProfileDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatINR, timeAgo } from '../../lib/format';

export function DriverRequestsPage() {
  const [requests, setRequests] = useState<DispatchRequestDTO[]>([]);
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [reqRes, profileRes] = await Promise.all([
        api.get<{ data: DispatchRequestDTO[] }>('/bookings/dispatch'),
        api.get<{ data: DriverProfileDTO }>('/drivers/me'),
      ]);
      setRequests(reqRes.data.data);
      setProfile(profileRes.data.data);
    } catch {
      setError('Failed to load requests.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  const respond = async (id: string, action: 'accept' | 'reject') => {
    setBusyId(id);
    try {
      await api.post(`/bookings/dispatch/${id}/${action}`);
      await load();
    } catch (err: any) {
      window.alert(err.response?.data?.error?.message || `Could not ${action} the request.`);
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) return <LoadingState label="Loading requests…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const isOffline = profile && !profile.isAvailable;

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Booking Requests</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
        New booking opportunities will appear here when you're online.
      </p>

      {isOffline && (
        <div className="card" style={{ marginBottom: 'var(--space-5)', borderLeft: '4px solid var(--color-warning)' }}>
          <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
            <p className="text-sm" style={{ margin: 0 }}>
              You're currently <strong>offline</strong>. Go online to receive booking offers.
            </p>
            <Link to="/driver/availability" className="btn btn-primary btn-sm" style={{ flexShrink: 0 }}>Go online</Link>
          </div>
        </div>
      )}

      {requests.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<Bell size={26} />}
              title="No new requests"
              text={
                isOffline
                  ? 'Go online to start receiving booking offers from customers nearby.'
                  : 'New booking opportunities will appear here when a customer nearby requests a driver.'
              }
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {requests.map((req) => (
            <div key={req.id} className="card" style={{ borderLeft: '4px solid var(--color-accent)' }}>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-4)' }}>
                  <div>
                    <h5 style={{ margin: 0 }}>
                      {req.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
                    </h5>
                    <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                      Offered {timeAgo(req.requestedAt)} · Response window until {new Date(req.timeoutAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <div style={{ display: 'grid', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <MapPin size={16} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                    <span className="text-sm">{req.pickupAddress}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <Navigation size={16} style={{ color: 'var(--color-danger)', flexShrink: 0 }} />
                    <span className="text-sm">{req.destinationAddress}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--gray-50)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)' }}>
                  <span className="text-sm text-muted">Estimated earning</span>
                  <span style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--font-bold)', color: 'var(--color-success)' }}>{formatINR(req.estimatedPrice)}</span>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => respond(req.id, 'accept')} disabled={busyId === req.id}>
                    {busyId === req.id ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Accept'}
                  </button>
                  <button className="btn btn-secondary" onClick={() => respond(req.id, 'reject')} disabled={busyId === req.id}>
                    Decline
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
