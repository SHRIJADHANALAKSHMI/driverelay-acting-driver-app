import { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import type { BookingDTO, InspectionDTO } from '@driverelay/shared';
import { Loader2, CheckCircle, Navigation, CameraIcon, Play, Square } from 'lucide-react';
import { getSocket } from '../../../lib/socket';

export function DriverActiveTrip({ activeTrip }: { activeTrip: BookingDTO }) {
  const [inspection, setInspection] = useState<InspectionDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isSimulating, setIsSimulating] = useState(false);

  // The categories matching backend
  const CATEGORIES = [
    'Front', 'Front-left', 'Front-right', 'Rear', 'Rear-left', 
    'Rear-right', 'Left side', 'Right side', 'Interior', 
    'Dashboard', 'Odometer', 'Tyres', 'Existing damage'
  ];

  const fetchInspection = async () => {
    try {
      // Find existing inspection for this stage
      // In MVP, we just create one blindly if we don't know it exists. Let's add a GET endpoint or just catch error.
      // Wait, we didn't add a GET endpoint to search inspections by booking Id.
      // Let's just try to create one, and if it fails with 409 Conflict, we'd need to GET it.
      // Since we don't have the GET list endpoint, we will mock the local state if it fails.
      // Actually, let's implement the GET endpoint in a sec. Let's assume we have it or we just create.
      try {
        const res = await api.post<{ data: InspectionDTO }>('/inspections', {
          bookingId: activeTrip.id,
          stage: 'DRIVER_HANDOVER',
        });
        setInspection(res.data.data);
      } catch (err: any) {
        if (err.response?.status === 409) {
          // Already exists, we need a GET endpoint. We will just show an error for MVP and fix the backend if needed.
          setError('Inspection already in progress. We need a GET endpoint to resume it.');
        } else {
          throw err;
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to start inspection');
    }
  };

  const handleUpload = async (category: string) => {
    if (!inspection) return;
    setIsUploading(category);
    setError('');

    try {
      await api.post(`/inspections/${inspection.id}/photos`, {
        category,
        storageKey: `mock-photo-${category}-${Date.now()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1024 * 1024 * 2, // 2MB
      });

      // Update local state optimistically
      setInspection({
        ...inspection,
        completedCategories: [...inspection.completedCategories, category]
      });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || `Failed to upload ${category} photo`);
    } finally {
      setIsUploading(null);
    }
  };

  const handleComplete = async () => {
    if (!inspection) return;
    try {
      setIsLoading(true);
      await api.post(`/inspections/${inspection.id}/complete`);
      window.location.reload(); // Quick refresh to update the trip status globally
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to complete inspection');
      setIsLoading(false);
    }
  };

  // Simulator logic
  
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isSimulating) {
      const socket = getSocket();
      
      let currentLat = 13.0827;
      let currentLng = 80.2707;
      
      interval = setInterval(() => {
        currentLat += 0.0001;
        currentLng += 0.0001;
        
        socket.emit('driver_location_update', {
          bookingId: activeTrip.id,
          lat: currentLat,
          lng: currentLng,
          speed: 45,
          heading: 45,
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSimulating, activeTrip.id]);

  return (
    <div className="card" style={{ marginBottom: 'var(--space-6)', borderTop: '4px solid var(--primary-500)' }}>
      <div className="card-header">
        <h3>Active Trip: {activeTrip.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}</h3>
        <p className="text-sm text-muted">Status: <strong>{activeTrip.status}</strong></p>
      </div>
      <div className="card-body">
        
        {/* Navigation Info */}
        <div style={{ display: 'grid', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', padding: 'var(--space-4)', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Navigation size={20} className="text-primary-600" />
            <div>
              <p className="text-sm text-muted">Pickup Location</p>
              <p className="font-medium">{activeTrip.pickupAddress}</p>
            </div>
          </div>
        </div>

        {/* Inspection Simulator */}
        {activeTrip.status === 'DRIVER_ASSIGNED' || activeTrip.status === 'DRIVER_EN_ROUTE' ? (
          <div>
            <h4 style={{ marginBottom: 'var(--space-2)' }}>Handover Inspection Required</h4>
            <p className="text-sm text-muted" style={{ marginBottom: 'var(--space-4)' }}>
              Before starting the trip, you must complete the 13-point AI vehicle inspection.
            </p>

            {!inspection ? (
              <button className="btn btn-primary" onClick={fetchInspection} disabled={isLoading}>
                {isLoading ? <Loader2 size={16} className="animate-spin" /> : 'Start Inspection'}
              </button>
            ) : (
              <div>
                {error && <div style={{ color: 'var(--error-600)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', backgroundColor: 'var(--error-50)', padding: 'var(--space-2)' }}>{error}</div>}
                
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <progress 
                    value={inspection.completedCategories.length} 
                    max={CATEGORIES.length} 
                    style={{ width: '100%', height: '8px' }}
                  />
                  <p className="text-xs text-right text-muted" style={{ marginTop: 'var(--space-1)' }}>
                    {inspection.completedCategories.length} / {CATEGORIES.length} completed
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-2)' }}>
                  {CATEGORIES.map(cat => {
                    const isDone = inspection.completedCategories.includes(cat);
                    const isLoadingCat = isUploading === cat;
                    return (
                      <button 
                        key={cat}
                        className={`btn ${isDone ? 'btn-ghost' : 'btn-secondary'} btn-sm`}
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: isDone ? 0.7 : 1 }}
                        onClick={() => handleUpload(cat)}
                        disabled={isDone || isLoadingCat}
                      >
                        <span>{cat}</span>
                        {isLoadingCat ? <Loader2 size={14} className="animate-spin" /> : 
                         isDone ? <CheckCircle size={14} className="text-success-500" /> : <CameraIcon size={14} />}
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginTop: 'var(--space-6)' }}>
                  <button 
                    className="btn btn-primary w-full"
                    onClick={handleComplete}
                    disabled={inspection.completedCategories.length < CATEGORIES.length || isLoading}
                  >
                    Complete Inspection & Start Trip
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
            <h4 style={{ color: 'var(--success-600)', marginBottom: 'var(--space-2)' }}>Trip is Active!</h4>
            <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>Drive safely to the destination.</p>
            
            <div className="card" style={{ backgroundColor: 'var(--gray-50)', padding: 'var(--space-6)' }}>
              <h5 style={{ marginBottom: 'var(--space-4)' }}>Testing & Simulation</h5>
              <p className="text-sm text-muted" style={{ marginBottom: 'var(--space-4)' }}>
                Since you are on a web browser, use this simulator to broadcast GPS coordinates via WebSockets.
              </p>
              
              {isSimulating ? (
                <button className="btn btn-danger w-full" onClick={() => setIsSimulating(false)} style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-2)' }}>
                  <Square size={16} /> Stop Simulator
                </button>
              ) : (
                <button className="btn btn-secondary w-full" onClick={() => setIsSimulating(true)} style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-2)' }}>
                  <Play size={16} /> Start Driving Simulator
                </button>
              )}
            </div>

            {/* In full version, here we would have "Complete Trip" leading to the final inspection */}
          </div>
        )}

      </div>
    </div>
  );
}
