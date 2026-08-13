import { useState, useEffect } from 'react';
import { getSocket } from '../../../lib/socket';
import { api } from '../../../lib/api';
import type { BookingDTO, VehicleDTO } from '@driverelay/shared';
import { Loader2, Calendar, MapPin, X, Navigation } from 'lucide-react';

export function BookingManager() {
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Telemetry state
  const [telemetry, setTelemetry] = useState<{ [bookingId: string]: { lat: number, lng: number, speed?: number, updatedAt: Date } }>({});

  const [form, setForm] = useState({
    vehicleId: '',
    tripType: 'VEHICLE_DELIVERY' as any,
    pickupAddress: '',
    pickupLat: 11.0168, // Coimbatore mock
    pickupLng: 76.9558,
    destinationAddress: '',
    destinationLat: 13.0827, // Chennai mock
    destinationLng: 80.2707,
    scheduledAt: '',
    notes: '',
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [bookingsRes, vehiclesRes] = await Promise.all([
        api.get<{ data: BookingDTO[] }>('/bookings'),
        api.get<{ data: VehicleDTO[] }>('/vehicles'),
      ]);
      setBookings(bookingsRes.data.data);
      setVehicles(vehiclesRes.data.data);
      if (vehiclesRes.data.data.length > 0) {
        setForm(f => ({ ...f, vehicleId: vehiclesRes.data.data[0].id }));
      }
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Socket listener for telemetry
  useEffect(() => {
    const socket = getSocket();
    
    // Join rooms for all active bookings
    bookings.forEach(b => {
      if (b.status === 'TRIP_STARTED' || b.status === 'TRIP_IN_PROGRESS') {
        socket.emit('join_trip', b.id);
      }
    });

    socket.on('location_updated', (data: { bookingId: string, lat: number, lng: number, speed?: number, timestamp: string }) => {
      setTelemetry(prev => ({
        ...prev,
        [data.bookingId]: {
          lat: data.lat,
          lng: data.lng,
          speed: data.speed,
          updatedAt: new Date(data.timestamp)
        }
      }));
    });

    return () => {
      bookings.forEach(b => {
        socket.emit('leave_trip', b.id);
      });
      socket.off('location_updated');
    };
  }, [bookings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    try {
      const payload = {
        ...form,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined,
      };
      await api.post('/bookings', payload);
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { label: string, class: string }> = {
      'REQUESTED': { label: 'Requested', class: 'badge-secondary' },
      'SEARCHING_DRIVER': { label: 'Finding Driver', class: 'badge-warning' },
      'DRIVER_ASSIGNED': { label: 'Driver Assigned', class: 'badge-success' },
      'DRIVER_EN_ROUTE': { label: 'Driver En Route', class: 'badge-success' },
      'TRIP_IN_PROGRESS': { label: 'In Progress', class: 'badge-success' },
      'TRIP_COMPLETED': { label: 'Completed', class: 'badge-primary' },
    };
    const mapped = map[status] || { label: status.replace(/_/g, ' '), class: 'badge-secondary' };
    return <span className={`badge ${mapped.class}`}>{mapped.label}</span>;
  };

  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
        <h3>Your Bookings</h3>
        <button 
          className="btn btn-primary btn-sm" 
          onClick={() => setIsModalOpen(true)}
          disabled={vehicles.length === 0}
        >
          Book a Driver
        </button>
      </div>

      {isLoading ? (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto' }} />
        </div>
      ) : bookings.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <div className="empty-state-icon"><Navigation size={24} /></div>
              <h4 className="empty-state-title">No active trips</h4>
              <p className="empty-state-text">
                {vehicles.length === 0 
                  ? 'Add a vehicle first to start booking drivers.' 
                  : 'When you book a driver, your trips will appear here.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {bookings.map((b) => (
            <div key={b.id} className="card" style={{ padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <div>
                  <h4 style={{ margin: 0 }}>
                    {b.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
                  </h4>
                  <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>
                    {new Date(b.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {getStatusBadge(b.status)}
              </div>
              <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
                <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                  <MapPin size={16} className="text-muted" />
                  <span className="text-sm">{b.pickupAddress}</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                  <Navigation size={16} className="text-muted" />
                  <span className="text-sm">{b.destinationAddress}</span>
                </div>
              </div>

              {/* Telemetry HUD */}
              {(b.status === 'TRIP_STARTED' || b.status === 'TRIP_IN_PROGRESS') && (
                <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-4)', backgroundColor: 'var(--gray-900)', color: 'var(--gray-100)', borderRadius: 'var(--radius-md)', fontFamily: 'monospace' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)', borderBottom: '1px solid var(--gray-700)', paddingBottom: 'var(--space-2)' }}>
                    <span style={{ color: 'var(--success-400)' }}>● LIVE TELEMETRY</span>
                    <span style={{ fontSize: '12px', color: 'var(--gray-400)' }}>
                      {telemetry[b.id] ? telemetry[b.id].updatedAt.toLocaleTimeString() : 'Waiting for signal...'}
                    </span>
                  </div>
                  {telemetry[b.id] ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)', fontSize: '14px' }}>
                      <div>
                        <span style={{ color: 'var(--gray-400)' }}>LAT:</span> {telemetry[b.id].lat.toFixed(6)}
                      </div>
                      <div>
                        <span style={{ color: 'var(--gray-400)' }}>LNG:</span> {telemetry[b.id].lng.toFixed(6)}
                      </div>
                      <div>
                        <span style={{ color: 'var(--gray-400)' }}>SPD:</span> {telemetry[b.id].speed || 0} km/h
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: '14px', color: 'var(--gray-500)', textAlign: 'center', padding: 'var(--space-2) 0' }}>
                      Connecting to vehicle GPS...
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 'var(--space-4)' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Book a Driver</h3>
              <button className="btn btn-ghost" style={{ padding: 'var(--space-2)' }} onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 'var(--space-4)' }}>
                {error && <div style={{ backgroundColor: 'var(--error-50)', color: 'var(--error-600)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)' }}>{error}</div>}
                
                <div>
                  <label className="label">Select Vehicle</label>
                  <select className="input" required value={form.vehicleId} onChange={(e) => setForm({...form, vehicleId: e.target.value})}>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.make} {v.model} ({v.registrationNumber})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Trip Type</label>
                  <select className="input" required value={form.tripType} onChange={(e) => setForm({...form, tripType: e.target.value as any})}>
                    <option value="VEHICLE_DELIVERY">Vehicle Delivery (A to B)</option>
                    <option value="PERSONAL_DRIVER">Personal Driver (Round Trip / Rental)</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div>
                    <label className="label">Pickup Address</label>
                    <input type="text" className="input" required value={form.pickupAddress} onChange={(e) => setForm({...form, pickupAddress: e.target.value})} placeholder="123 Main St" />
                  </div>
                  <div>
                    <label className="label">Destination</label>
                    <input type="text" className="input" required value={form.destinationAddress} onChange={(e) => setForm({...form, destinationAddress: e.target.value})} placeholder="456 Cross St" />
                  </div>
                </div>

                <div>
                  <label className="label">Schedule Time (Optional)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <Calendar size={20} className="text-muted" />
                    <input type="datetime-local" className="input" value={form.scheduledAt} onChange={(e) => setForm({...form, scheduledAt: e.target.value})} />
                  </div>
                  <p className="text-xs text-muted" style={{ marginTop: 'var(--space-1)' }}>Leave blank for immediately</p>
                </div>

                <div>
                  <label className="label">Notes for Driver</label>
                  <textarea className="input" value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} placeholder="Any special instructions?" rows={2} />
                </div>

                <div style={{ marginTop: 'var(--space-4)', display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    {isSubmitting && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                    Confirm Booking
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
