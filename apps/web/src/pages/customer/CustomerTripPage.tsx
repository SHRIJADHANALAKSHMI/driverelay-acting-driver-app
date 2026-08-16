import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, Navigation, Route, Camera, FileText, Star } from 'lucide-react';
import { api } from '../../lib/api';
import type { BookingDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { TripMap } from '../../components/TripMap';
import { InspectionFlow } from '../../components/InspectionFlow';
import { formatINR, formatDateTime } from '../../lib/format';
import { socket } from '../../lib/socket';

// Journey milestones in order — maps to the vehicle-delivery / personal-driver flow
const JOURNEY_STEPS = [
  'REQUESTED',
  'SEARCHING_DRIVER',
  'DRIVER_ASSIGNED',
  'DRIVER_EN_ROUTE',
  'DRIVER_ARRIVED',
  'INSPECTION_PENDING',
  'INSPECTION_COMPLETED',
  'HANDOVER_PENDING',
  'VEHICLE_HANDED_OVER',
  'TRIP_STARTED',
  'TRIP_IN_PROGRESS',
  'DESTINATION_REACHED',
  'FINAL_INSPECTION_PENDING',
  'FINAL_INSPECTION_COMPLETED',
  'TRIP_COMPLETED',
];

const STEP_LABELS: Record<string, { label: string; sub: string }> = {
  REQUESTED: { label: 'Booking requested', sub: 'We received your request' },
  SEARCHING_DRIVER: { label: 'Finding a driver', sub: 'Matching verified drivers nearby' },
  DRIVER_ASSIGNED: { label: 'Driver assigned', sub: 'Your driver is preparing to leave' },
  DRIVER_EN_ROUTE: { label: 'Driver en route', sub: 'Heading to the pickup location' },
  DRIVER_ARRIVED: { label: 'Driver arrived', sub: 'At the pickup location' },
  INSPECTION_PENDING: { label: 'Vehicle inspection', sub: 'Guided photo inspection' },
  INSPECTION_COMPLETED: { label: 'Inspection complete', sub: 'All photos captured & verified' },
  HANDOVER_PENDING: { label: 'Handover', sub: 'Customer + driver confirmation' },
  VEHICLE_HANDED_OVER: { label: 'Vehicle handed over', sub: 'Keys exchanged, trip begins' },
  TRIP_STARTED: { label: 'Trip started', sub: 'Live tracking enabled' },
  TRIP_IN_PROGRESS: { label: 'Trip in progress', sub: 'Live tracking enabled' },
  DESTINATION_REACHED: { label: 'Destination reached', sub: 'Final inspection begins' },
  FINAL_INSPECTION_PENDING: { label: 'Final inspection', sub: 'Documenting the vehicle' },
  FINAL_INSPECTION_COMPLETED: { label: 'Final inspection complete', sub: 'AI analysis in progress' },
  TRIP_COMPLETED: { label: 'Trip completed', sub: 'Report being generated' },
};

export function CustomerTripPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [booking, setBooking] = useState<BookingDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const showInspection = searchParams.get('inspection') === '1';

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: BookingDTO | null }>('/bookings/active/customer');
      setBooking(res.data.data);
      if (res.data.data) {
        // Join live tracking room
        socket.emit('join_trip', res.data.data.id);
      }
    } catch {
      setError('Failed to load your current trip.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (booking?.id) socket.emit('leave_trip', booking.id);
    };
  }, []);

  // Live location updates
  useEffect(() => {
    if (!booking?.id) return;
    const handler = (data: { lat: number; lng: number; timestamp?: string }) => {
      setDriverPos({ lat: data.lat, lng: data.lng });
      setLastUpdate(data.timestamp ?? new Date().toISOString());
    };
    socket.on('location_updated', handler);
    return () => {
      socket.off('location_updated', handler);
    };
  }, [booking?.id]);

  // Poll booking state
  useEffect(() => {
    if (!booking?.id) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get<{ data: BookingDTO }>(`/bookings/${booking.id}`);
        if (res.data.data.status !== booking.status) setBooking(res.data.data);
      } catch {
        /* noop */
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [booking?.id]);

  if (isLoading) return <LoadingState label="Loading your trip…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (!booking) {
    return (
      <div className="card">
        <div className="card-body">
          <EmptyState
            icon={<Route size={26} />}
            title="No active trip"
            text="Book a driver and your live trip with tracking, inspection and AI report will appear here."
            action={<Link to="/dashboard/book" className="btn btn-primary btn-sm">Book a driver</Link>}
          />
        </div>
      </div>
    );
  }

  // Guided photo inspection (customer before-handover / final)
  if (showInspection) {
    const stage = ['DESTINATION_REACHED', 'FINAL_INSPECTION_PENDING', 'FINAL_INSPECTION_COMPLETED'].includes(booking.status)
      ? 'TRIP_COMPLETION'
      : 'CUSTOMER_BEFORE_HANDOVER';
    return (
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <h3 style={{ margin: 0 }}>
            {stage === 'TRIP_COMPLETION' ? 'Final vehicle inspection' : 'Vehicle inspection'}
          </h3>
          <StatusBadge status={booking.status} />
        </div>
        <InspectionFlow
          bookingId={booking.id}
          stage={stage}
          onComplete={() => setSearchParams({})}
          onCancel={() => setSearchParams({})}
        />
      </div>
    );
  }

  const currentIndex = JOURNEY_STEPS.indexOf(booking.status);
  const isTracking = ['TRIP_STARTED', 'TRIP_IN_PROGRESS', 'TRIP_PAUSED'].includes(booking.status);
  const isDelivery = booking.tripType === 'VEHICLE_DELIVERY';

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
        <div>
          <h3 style={{ marginBottom: 'var(--space-1)' }}>
            {isDelivery ? 'Vehicle delivery' : 'Personal driver'}
          </h3>
          <p className="text-xs text-muted">Booking {booking.id.slice(0, 8).toUpperCase()} · {formatDateTime(booking.createdAt)}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      {/* Journey timeline */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ padding: 'var(--space-5)' }}>
          <p className="text-xs" style={{ fontWeight: 'var(--font-semibold)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-tertiary)', marginBottom: 'var(--space-4)' }}>
            Journey
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {JOURNEY_STEPS.map((step, i) => {
              const info = STEP_LABELS[step];
              const isDone = currentIndex > i;
              const isCurrent = currentIndex === i;
              if (!info) return null;
              return (
                <div key={step} style={{ display: 'flex', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        border: `2px solid ${isDone ? 'var(--color-success)' : isCurrent ? 'var(--color-accent)' : 'var(--color-border)'}`,
                        backgroundColor: isDone ? 'var(--color-success-light)' : isCurrent ? 'var(--color-accent-light)' : '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: isDone ? 'var(--color-success)' : isCurrent ? 'var(--color-accent)' : 'var(--color-text-tertiary)',
                      }}
                    >
                      {isDone ? '✓' : isCurrent ? '●' : '○'}
                    </div>
                    {i < JOURNEY_STEPS.length - 1 && (
                      <div style={{ width: 2, flex: 1, minHeight: 24, backgroundColor: isDone ? 'var(--color-success)' : 'var(--color-border)' }} />
                    )}
                  </div>
                  <div style={{ paddingBottom: 'var(--space-3)', paddingTop: 2 }}>
                    <p className="text-sm" style={{ margin: 0, fontWeight: isCurrent ? 'var(--font-semibold)' : 'var(--font-normal)', color: isCurrent ? 'var(--color-text-primary)' : isDone ? 'var(--color-text-secondary)' : 'var(--color-text-tertiary)' }}>
                      {info.label}
                    </p>
                    {isCurrent && <p className="text-xs text-muted" style={{ margin: 0 }}>{info.sub}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Map */}
      {isTracking || currentIndex >= 0 ? (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <TripMap
            pickup={{ lat: booking.pickupLat, lng: booking.pickupLng }}
            destination={{ lat: booking.destinationLat, lng: booking.destinationLng }}
            driver={driverPos ?? undefined}
            height={280}
          />
          {isTracking && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--space-2)' }}>
              <p className="text-xs text-muted" style={{ margin: 0 }}>
                {driverPos ? 'Live driver location' : 'Driver location updates when the trip starts'}
                {lastUpdate ? ` · updated ${formatDateTime(lastUpdate)}` : ''}
              </p>
              {driverPos && (
                <span className="badge badge-accent" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-accent)', display: 'inline-block' }} /> LIVE
                </span>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* Route summary */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <MapPin size={16} style={{ color: 'var(--color-accent)', marginTop: 2, flexShrink: 0 }} />
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Pickup</p>
              <p className="text-sm" style={{ margin: 0, color: 'var(--color-text-primary)' }}>{booking.pickupAddress}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <Navigation size={16} style={{ color: 'var(--color-danger)', marginTop: 2, flexShrink: 0 }} />
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Destination</p>
              <p className="text-sm" style={{ margin: 0, color: 'var(--color-text-primary)' }}>{booking.destinationAddress}</p>
            </div>
          </div>
          {booking.plannedDistanceKm && (
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border-light)', paddingTop: 'var(--space-3)' }}>
              <span className="text-sm text-muted">Distance</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{booking.plannedDistanceKm} km</span>
            </div>
          )}
          {booking.estimatedPrice ? (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-sm text-muted">Est. price</span>
              <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{formatINR(booking.estimatedPrice)}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Driver card */}
      {booking.driverName && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'var(--color-accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-lg)', fontWeight: 'var(--font-bold)', flexShrink: 0 }}>
              {booking.driverName.charAt(0)}
            </div>
            <div style={{ flex: 1 }}>
              <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                {booking.driverName}
                <span className="badge badge-success" style={{ marginLeft: 'var(--space-2)' }}><Star size={10} fill="currentColor" /> Verified driver</span>
              </p>
              {booking.vehicleLabel && <p className="text-xs text-muted" style={{ margin: 0 }}>{booking.vehicleLabel}</p>}
            </div>
          </div>
        </div>
      )}

      {/* Context actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
        {['INSPECTION_PENDING', 'INSPECTION_COMPLETED'].includes(booking.status) && (
          <Link to="/dashboard/trip?inspection=1" className="btn btn-primary">
            <Camera size={16} /> Vehicle inspection
          </Link>
        )}
        {['TRIP_COMPLETED', 'REPORT_PROCESSING', 'REPORT_READY'].includes(booking.status) && (
          <Link to="/dashboard/reports" className="btn btn-primary">
            <FileText size={16} /> View trip report
          </Link>
        )}
        {booking.status === 'REPORT_READY' && (
          <Link to="/dashboard/reports" className="btn btn-primary">
            <FileText size={16} /> AI report ready
          </Link>
        )}
        {['REQUESTED', 'SEARCHING_DRIVER'].includes(booking.status) && (
          <button
            className="btn btn-secondary"
            style={{ color: 'var(--color-danger)' }}
            onClick={async () => {
              if (!window.confirm('Cancel this booking?')) return;
              try {
                await api.post(`/bookings/${booking.id}/cancel`, { reason: 'Cancelled from trip page' });
                load();
              } catch {
                window.alert('Could not cancel the booking.');
              }
            }}
          >
            Cancel booking
          </button>
        )}
        {booking.status === 'CANCELLED' && (
          <button className="btn btn-secondary" onClick={() => navigate('/dashboard/book')}>Book again</button>
        )}
      </div>
    </div>
  );
}
