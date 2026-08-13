import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import type { DriverProfileDTO, DispatchRequestDTO, BookingDTO } from '@driverelay/shared';
import { Loader2, CheckCircle, ShieldAlert, FileText, Bell, Navigation, MapPin } from 'lucide-react';
import { DriverActiveTrip } from './components/DriverActiveTrip';

export function DriverHomePage() {
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [dispatchRequests, setDispatchRequests] = useState<DispatchRequestDTO[]>([]);
  const [activeTrip, setActiveTrip] = useState<BookingDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  const [licenseNumber, setLicenseNumber] = useState('');

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const res = await api.get<{ data: DriverProfileDTO }>('/drivers/me');
      setProfile(res.data.data);
    } catch (err) {
      console.error('Failed to load driver profile', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDispatchRequests = async () => {
    try {
      const res = await api.get<{ data: DispatchRequestDTO[] }>('/bookings/dispatch');
      setDispatchRequests(res.data.data);
    } catch (err) {
      console.error('Failed to load dispatch requests', err);
    }
  };

  const fetchActiveTrip = async () => {
    try {
      const res = await api.get<{ data: BookingDTO | null }>('/bookings/active');
      setActiveTrip(res.data.data);
    } catch (err) {
      console.error('Failed to load active trip', err);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchActiveTrip();
  }, []);

  // Poll for dispatch requests if the driver is VERIFIED, online, and has no active trip
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (profile?.status === 'VERIFIED' && profile?.isAvailable && !activeTrip) {
      fetchDispatchRequests(); // Fetch immediately
      interval = setInterval(fetchDispatchRequests, 5000); // poll every 5s
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [profile?.status, profile?.isAvailable, activeTrip]);

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      await api.post('/drivers/verification', {
        licenseNumber,
        documentStorageKey: 'mock-s3-key-1234', // Mocked for MVP
      });
      await fetchProfile();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to submit verification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcceptJob = async (dispatchId: string) => {
    try {
      await api.post(`/bookings/dispatch/${dispatchId}/accept`);
      await fetchDispatchRequests(); // Refresh list
    } catch (err: any) {
      console.error('Failed to accept job', err);
      alert(err.response?.data?.error?.message || 'Failed to accept job');
    }
  };

  const handleRejectJob = async (dispatchId: string) => {
    try {
      await api.post(`/bookings/dispatch/${dispatchId}/reject`);
      await fetchDispatchRequests(); // Refresh list
    } catch (err: any) {
      console.error('Failed to reject job', err);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
        <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!profile) {
    return <div>Failed to load profile.</div>;
  }

  // Pending Verification State
  if (profile.status === 'PENDING_VERIFICATION') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', paddingTop: 'var(--space-8)' }}>
        <div className="card">
          <div className="card-header" style={{ textAlign: 'center', padding: 'var(--space-8) var(--space-4) var(--space-4)' }}>
            <div style={{ 
              width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--warning-100)', 
              color: 'var(--warning-600)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto var(--space-4)' 
            }}>
              <ShieldAlert size={32} />
            </div>
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Verification Required</h2>
            <p className="text-sm">We need to verify your driving license before you can accept trips.</p>
          </div>
          <div className="card-body" style={{ padding: '0 var(--space-8) var(--space-8)' }}>
            {profile.licenseNumber ? (
              <div style={{ textAlign: 'center', backgroundColor: 'var(--gray-50)', padding: 'var(--space-6)', borderRadius: 'var(--radius-md)' }}>
                <CheckCircle size={24} style={{ color: 'var(--success-500)', margin: '0 auto var(--space-2)' }} />
                <h4 style={{ margin: 0 }}>Documents Submitted</h4>
                <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>Our team is reviewing your documents. This usually takes 1-2 business days.</p>
              </div>
            ) : (
              <form onSubmit={handleVerificationSubmit} style={{ display: 'grid', gap: 'var(--space-4)' }}>
                {error && (
                  <div style={{ backgroundColor: 'var(--error-50)', color: 'var(--error-600)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)' }}>
                    {error}
                  </div>
                )}
                <div>
                  <label className="label">Driver's License Number</label>
                  <input type="text" className="input" required value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())} placeholder="TN 38 20200000000" style={{ textTransform: 'uppercase' }} />
                </div>
                <div>
                  <label className="label">Upload License Photo</label>
                  <div style={{ 
                    border: '2px dashed var(--gray-300)', padding: 'var(--space-6)', borderRadius: 'var(--radius-md)',
                    textAlign: 'center', backgroundColor: 'var(--gray-50)', cursor: 'not-allowed'
                  }}>
                    <FileText size={24} style={{ color: 'var(--gray-400)', margin: '0 auto var(--space-2)' }} />
                    <p className="text-sm text-muted">Upload mocked for MVP phase.</p>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ marginTop: 'var(--space-2)' }}>
                  {isSubmitting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Submit for Verification'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Verified State (Normal Dashboard)
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Driver Dashboard</h1>
        <p className="page-subtitle">Manage your availability and view job requests.</p>
      </div>

      {activeTrip ? (
        <DriverActiveTrip activeTrip={activeTrip} />
      ) : (
        <>
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4>Availability</h4>
              <p className="text-sm">Toggle your availability to receive job requests.</p>
            </div>
            <button
              className="btn btn-secondary"
              style={{ padding: 'var(--space-3) var(--space-6)', borderRadius: 'var(--radius-full)' }}
              onClick={() => {
                // In a real app we'd call an API to toggle availability.
                // For MVP testing, let's just optimistically toggle it locally for testing
                setProfile({ ...profile, isAvailable: !profile.isAvailable });
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: profile.isAvailable ? 'var(--success-500)' : 'var(--danger-500)', display: 'inline-block', marginRight: 'var(--space-2)' }} />
              {profile.isAvailable ? 'Online' : 'Offline'}
            </button>
          </div>
        </div>
      </div>

      {dispatchRequests.length > 0 && (
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', color: 'var(--primary-600)' }}>
            <Bell size={20} className="animate-pulse" /> New Job Offer!
          </h3>
          <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
            {dispatchRequests.map(req => (
              <div key={req.id} className="card" style={{ borderLeft: '4px solid var(--primary-500)' }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>
                        {req.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
                      </h4>
                      <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>
                        Estimated Earning: <span style={{ color: 'var(--success-600)', fontWeight: 'bold' }}>₹{req.estimatedPrice}</span>
                      </p>
                    </div>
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
                    <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => handleAcceptJob(req.id)}>Accept Job</button>
                    <button className="btn btn-secondary" onClick={() => handleRejectJob(req.id)}>Decline</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {dispatchRequests.length === 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <h4 className="empty-state-title">No active trip</h4>
              <p className="empty-state-text">Go online to start receiving job requests from nearby customers.</p>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Completed Trips</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{profile.completedTrips}</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Rating</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{profile.rating > 0 ? profile.rating.toFixed(1) : '—'}</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-1)' }}>Acceptance</p>
            <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{100 - profile.cancellationRate}%</p>
          </div>
        </div>
      </div>
    </>
    )}
    </div>
  );
}
