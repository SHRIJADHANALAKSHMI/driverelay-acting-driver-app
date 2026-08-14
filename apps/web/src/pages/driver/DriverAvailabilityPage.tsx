import { useEffect, useState } from 'react';
import { Circle, Loader2, MapPin, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { DriverProfileDTO } from '@driverelay/shared';
import { LoadingState, ErrorState } from '../../components/ui/PageState';

export function DriverAvailabilityPage() {
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isToggling, setIsToggling] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data: DriverProfileDTO }>('/drivers/me');
      setProfile(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load availability.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async () => {
    if (!profile) return;
    setIsToggling(true);
    setError('');
    setLocationNote(null);
    try {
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
          setLocationNote('Your current location was shared so dispatch can match nearby bookings.');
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

  if (isLoading) return <LoadingState label="Loading availability…" />;
  if (error && !profile) return <ErrorState message={error} onRetry={load} />;
  if (!profile) return null;

  if (profile.status !== 'VERIFIED') {
    return (
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
            <CheckCircle2 size={32} style={{ color: 'var(--color-warning)', margin: '0 auto var(--space-3)' }} />
            <h4 style={{ marginBottom: 'var(--space-2)' }}>Verification required</h4>
            <p className="text-sm" style={{ marginBottom: 'var(--space-5)' }}>
              You can go online only after your driver profile is verified. This usually takes 1–2 business days.
            </p>
            <a href="/driver/verification" className="btn btn-primary">Check verification status</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Availability</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
        Control when you receive booking offers.
      </p>

      <div className="card" style={{ borderLeft: `4px solid ${profile.isAvailable ? 'var(--color-success)' : 'var(--gray-300)'}` }}>
        <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', backgroundColor: profile.isAvailable ? 'var(--color-success-light)' : 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
            <Circle size={36} fill={profile.isAvailable ? 'var(--color-success)' : 'transparent'} style={{ color: profile.isAvailable ? 'var(--color-success)' : 'var(--color-text-tertiary)' }} />
          </div>
          <h3 style={{ marginBottom: 'var(--space-2)', color: profile.isAvailable ? 'var(--color-success)' : 'var(--color-text-tertiary)' }}>
            {profile.isAvailable ? 'ONLINE' : 'OFFLINE'}
          </h3>
          <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
            {profile.isAvailable
              ? 'You are eligible to receive nearby bookings.'
              : 'Go online to start receiving booking offers.'}
          </p>

          {error && (
            <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              {error}
            </div>
          )}
          {locationNote && (
            <div style={{ backgroundColor: 'var(--color-info-light)', color: 'var(--color-info)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <MapPin size={14} /> {locationNote}
            </div>
          )}

          <button
            className={`btn ${profile.isAvailable ? 'btn-secondary' : 'btn-primary'} btn-lg`}
            style={{ width: '100%' }}
            onClick={toggle}
            disabled={isToggling}
          >
            {isToggling ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : null}
            {profile.isAvailable ? 'Go offline' : 'Go online'}
          </button>
        </div>
      </div>
    </div>
  );
}
