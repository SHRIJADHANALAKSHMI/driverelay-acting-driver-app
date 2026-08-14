import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Circle, Star, CheckCircle2, Wallet, MapPin, Navigation, Loader2, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/api';
import type { DriverProfileDTO, DispatchRequestDTO, BookingDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatINR } from '../../lib/format';
import { DriverActiveTrip } from './components/DriverActiveTrip';

export function DriverHomePage() {
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [dispatchRequests, setDispatchRequests] = useState<DispatchRequestDTO[]>([]);
  const [activeTrip, setActiveTrip] = useState<BookingDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isToggling, setIsToggling] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [profileRes, activeRes] = await Promise.all([
        api.get<{ data: DriverProfileDTO }>('/drivers/me'),
        api.get<{ data: BookingDTO | null }>('/bookings/active'),
      ]);
      setProfile(profileRes.data.data);
      setActiveTrip(activeRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load your dashboard.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadDispatches = async () => {
    try {
      const res = await api.get<{ data: DispatchRequestDTO[] }>('/bookings/dispatch');
      setDispatchRequests(res.data.data);
    } catch {
      /* noop */
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Poll dispatch offers when verified + online + no active trip
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (profile?.status === 'VERIFIED' && profile?.isAvailable && !activeTrip) {
      loadDispatches();
      interval = setInterval(loadDispatches, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [profile?.status, profile?.isAvailable, activeTrip]);

  const toggleAvailability = async () => {
    if (!profile) return;
    setIsToggling(true);
    setError('');
    try {
      // Use browser location when going online so dispatch can rank by distance
      let lat: number | undefined;
      let lng: number | undefined;
      if (!profile.isAvailable && 'geolocation' in navigator) {
        const pos = await new Promise<{ lat: number; lng: number } | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
            () => resolve(null),
            { timeout: 8000 }
          );
        });
        if (pos) {
          lat = pos.lat;
          lng = pos.lng;
        }
      }
      const res = await api.patch<{ data: DriverProfileDTO }>('/drivers/availability', {
        isAvailable: !profile.isAvailable,
        ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
      });
      setProfile(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not update availability.');
    } finally {
      setIsToggling(false);
    }
  };

  const acceptJob = async (dispatchId: string) => {
    try {
      await api.post(`/bookings/dispatch/${dispatchId}/accept`);
      await load();
      await loadDispatches();
    } catch (err: any) {
      window.alert(err.response?.data?.error?.message || 'Could not accept the request.');
    }
  };

  const rejectJob = async (dispatchId: string) => {
    try {
      await api.post(`/bookings/dispatch/${dispatchId}/reject`);
      await loadDispatches();
    } catch {
      /* noop */
    }
  };

  if (isLoading) return <LoadingState label="Loading your dashboard…" />;
  if (error && !profile) return <ErrorState message={error} onRetry={load} />;
  if (!profile) return null;

  // Pending verification state
  if (profile.status === 'PENDING_VERIFICATION' || profile.status === 'REJECTED') {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <div className="card">
          <div className="card-header" style={{ textAlign: 'center', padding: 'var(--space-8) var(--space-4) var(--space-4)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: profile.status === 'REJECTED' ? 'var(--color-danger-light)' : 'var(--color-warning-light)', color: profile.status === 'REJECTED' ? 'var(--color-danger)' : 'var(--color-warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
              <ShieldAlert size={32} />
            </div>
            <h3 style={{ marginBottom: 'var(--space-2)' }}>
              {profile.status === 'REJECTED' ? 'Verification rejected' : 'Verification required'}
            </h3>
            <p className="text-sm">
              {profile.status === 'REJECTED'
                ? 'Your driver verification was not approved. Contact support to appeal.'
                : profile.licenseNumber
                  ? 'Your documents are under review. This usually takes 1–2 business days.'
                  : 'We need to verify your driving licence before you can accept trips.'}
            </p>
          </div>
          <div className="card-body" style={{ paddingTop: 0 }}>
            {profile.licenseNumber ? (
              <div style={{ textAlign: 'center', backgroundColor: 'var(--gray-50)', padding: 'var(--space-6)', borderRadius: 'var(--radius-md)' }}>
                <CheckCircle2 size={24} style={{ color: 'var(--color-success)', margin: '0 auto var(--space-2)' }} />
                <h5 style={{ margin: 0 }}>Documents submitted</h5>
                <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>Licence {profile.licenseNumber}</p>
              </div>
            ) : (
              <Link to="/driver/verification" className="btn btn-primary" style={{ width: '100%' }}>
                Complete verification
              </Link>
            )}
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
              <Link to="/driver/support" className="btn btn-secondary" style={{ flex: 1 }}>Contact support</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-5)' }}>
        <div>
          <h3 style={{ marginBottom: 'var(--space-1)' }}>Driver Dashboard</h3>
          <p className="text-sm">Manage your availability and trips.</p>
        </div>
        <StatusBadge status={profile.status} />
      </div>

      {/* Availability */}
      <div className="card" style={{ marginBottom: 'var(--space-5)', borderLeft: `4px solid ${profile.isAvailable ? 'var(--color-success)' : 'var(--gray-300)'}` }}>
        <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: profile.isAvailable ? 'var(--color-success-light)' : 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Circle size={22} fill={profile.isAvailable ? 'var(--color-success)' : 'transparent'} style={{ color: profile.isAvailable ? 'var(--color-success)' : 'var(--color-text-tertiary)' }} />
            </div>
            <div>
              <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                {profile.isAvailable ? 'ONLINE' : 'OFFLINE'}
              </p>
              <p className="text-xs text-muted" style={{ margin: 0 }}>
                {profile.isAvailable ? 'You are eligible to receive nearby bookings.' : 'Go online to start receiving booking offers.'}
              </p>
            </div>
          </div>
          <button className={`btn ${profile.isAvailable ? 'btn-secondary' : 'btn-primary'}`} onClick={toggleAvailability} disabled={isToggling} style={{ flexShrink: 0 }}>
            {isToggling ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : null}
            {profile.isAvailable ? 'Go offline' : 'Go online'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Completed trips</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{profile.completedTrips}</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Rating</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              {profile.rating > 0 ? profile.rating.toFixed(1) : '—'}
              {profile.rating > 0 && <Star size={16} fill="var(--color-warning)" style={{ color: 'var(--color-warning)' }} />}
            </p>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Acceptance</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{100 - profile.cancellationRate}%</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Experience</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{profile.experienceYears}y</p>
          </div>
        </div>
      </div>

      {/* Active trip */}
      {activeTrip ? (
        <DriverActiveTrip activeTrip={activeTrip} />
      ) : dispatchRequests.length > 0 ? (
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <h4 style={{ marginBottom: 'var(--space-3)' }}>New booking offers</h4>
          <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
            {dispatchRequests.map((req) => (
              <div key={req.id} className="card" style={{ borderLeft: '4px solid var(--color-accent)' }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                    <div>
                      <h5 style={{ margin: 0 }}>{req.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}</h5>
                      <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>
                        Estimated earning: <span style={{ color: 'var(--color-success)', fontWeight: 'var(--font-bold)' }}>{formatINR(req.estimatedPrice)}</span>
                      </p>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <div style={{ display: 'grid', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                      <MapPin size={16} className="text-muted" />
                      <span className="text-sm">{req.pickupAddress}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                      <Navigation size={16} className="text-muted" />
                      <span className="text-sm">{req.destinationAddress}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => acceptJob(req.id)}>Accept</button>
                    <button className="btn btn-secondary" onClick={() => rejectJob(req.id)}>Decline</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
          <div className="card-body">
            <EmptyState
              icon={<Wallet size={26} />}
              title={profile.isAvailable ? 'No active trip' : 'You are offline'}
              text={
                profile.isAvailable
                  ? 'New booking opportunities will appear here when a customer nearby requests a driver.'
                  : 'Go online to start receiving booking offers from customers nearby.'
              }
            />
          </div>
        </div>
      )}

      {/* Quick links */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <Link to="/driver/availability" className="btn btn-secondary btn-sm">Availability settings</Link>
        <Link to="/driver/requests" className="btn btn-secondary btn-sm">All requests</Link>
        <Link to="/driver/history" className="btn btn-secondary btn-sm">Trip history</Link>
        <Link to="/driver/performance" className="btn btn-secondary btn-sm">Performance</Link>
      </div>
    </div>
  );
}
