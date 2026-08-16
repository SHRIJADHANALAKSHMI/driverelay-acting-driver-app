import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navigation, MapPin, Play, Square, Loader2, Camera, CheckCircle2, Flag, Gauge } from 'lucide-react';
import { api } from '../../../lib/api';
import type { BookingDTO } from '@driverelay/shared';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { TripMap } from '../../../components/TripMap';
import { InspectionFlow } from '../../../components/InspectionFlow';
import { socket } from '../../../lib/socket';
import { formatINR } from '../../../lib/format';

interface DriverActiveTripProps {
  activeTrip: BookingDTO;
  onChanged?: (booking: BookingDTO | null) => void;
}

export function DriverActiveTrip({ activeTrip, onChanged }: DriverActiveTripProps) {
  const [booking, setBooking] = useState<BookingDTO>(activeTrip);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [error, setError] = useState('');
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [showInspection, setShowInspection] = useState(false);

  const status = booking.status;

  const transition = async (toState: string, metadata?: Record<string, unknown>) => {
    setIsTransitioning(true);
    setError('');
    try {
      const res = await api.post<{ data: BookingDTO }>(`/bookings/${booking.id}/transition`, { toState, metadata });
      setBooking(res.data.data);
      onChanged?.(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not update the trip.');
    } finally {
      setIsTransitioning(false);
    }
  };

  // Broadcast location during simulation
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isSimulating) {
      const startLat = booking.pickupLat;
      const startLng = booking.pickupLng;
      const endLat = booking.destinationLat;
      const endLng = booking.destinationLng;
      let t = 0;
      interval = setInterval(() => {
        t += 0.005;
        const lat = startLat + (endLat - startLat) * Math.min(1, t);
        const lng = startLng + (endLng - startLng) * Math.min(1, t);
        const pos = { lat, lng };
        setDriverPos(pos);
        socket.emit('driver_location_update', {
          bookingId: booking.id,
          lat,
          lng,
          speed: 65,
          heading: 45,
        });
        if (t >= 1) setIsSimulating(false);
      }, 1500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSimulating, booking.id, booking.pickupLat, booking.pickupLng, booking.destinationLat, booking.destinationLng]);

  const canTrack = ['TRIP_STARTED', 'TRIP_IN_PROGRESS', 'TRIP_PAUSED'].includes(status);
  const inTrip = ['TRIP_STARTED', 'TRIP_IN_PROGRESS', 'TRIP_PAUSED', 'DESTINATION_REACHED'].includes(status);

  return (
    <div>
      {/* Trip header */}
      <div className="card" style={{ marginBottom: 'var(--space-4)', borderTop: '4px solid var(--color-accent)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
            <div>
              <h4 style={{ margin: 0 }}>
                {booking.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}
              </h4>
              <p className="text-xs text-muted" style={{ margin: 0 }}>{booking.id.slice(0, 8).toUpperCase()}</p>
            </div>
            <StatusBadge status={status} />
          </div>

          <div style={{ display: 'grid', gap: 'var(--space-2)', backgroundColor: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)' }}>
            <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
              <MapPin size={16} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
              <span className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>{booking.pickupAddress}</span>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
              <Navigation size={16} style={{ color: 'var(--color-danger)', flexShrink: 0 }} />
              <span className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>{booking.destinationAddress}</span>
            </div>

            {/* Customer Contact Affordance */}
            {booking.customerPhone && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 'var(--space-2)', borderTop: '1px solid var(--color-border-light)' }}>
                <div>
                  <span className="text-xs text-muted">Customer Mobile:</span>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)' }}>{booking.customerPhone}</p>
                </div>
                <a
                  href={`tel:${booking.customerPhone.replace(/[^0-9+]/g, '')}`}
                  className="btn btn-primary btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)', textDecoration: 'none' }}
                >
                  📞 Call Customer
                </a>
              </div>
            )}

            {booking.estimatedPrice ? (
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', paddingTop: 'var(--space-2)', borderTop: '1px solid var(--color-border-light)' }}>
                <span className="text-sm text-muted">Estimated earning</span>
                <span className="text-sm" style={{ fontWeight: 'var(--font-bold)', color: 'var(--color-success)' }}>{formatINR(booking.estimatedPrice)}</span>
              </div>
            ) : null}
          </div>

          {error && (
            <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              {error}
            </div>
          )}

          {/* Map */}
          {(canTrack || status === 'DRIVER_EN_ROUTE' || status === 'DRIVER_ARRIVED') && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <TripMap
                pickup={{ lat: booking.pickupLat, lng: booking.pickupLng }}
                destination={{ lat: booking.destinationLat, lng: booking.destinationLng }}
                driver={driverPos ?? undefined}
                height={260}
              />
            </div>
          )}

          {/* Actions by state */}
          {status === 'DRIVER_ASSIGNED' && (
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => transition('DRIVER_EN_ROUTE')} disabled={isTransitioning}>
              {isTransitioning ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Navigation size={16} /> Start heading to pickup</>}
            </button>
          )}

          {status === 'DRIVER_EN_ROUTE' && (
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => transition('DRIVER_ARRIVED')} disabled={isTransitioning}>
              {isTransitioning ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><MapPin size={16} /> I've arrived at pickup</>}
            </button>
          )}

          {['DRIVER_ARRIVED', 'INSPECTION_PENDING', 'INSPECTION_COMPLETED', 'HANDOVER_PENDING'].includes(status) && (
            <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
              {!showInspection && (
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => setShowInspection(true)}>
                  <Camera size={16} /> {status === 'DRIVER_ARRIVED' || status === 'INSPECTION_PENDING' ? 'Complete vehicle inspection' : 'Resume inspection'}
                </button>
              )}
              {showInspection && (
                <InspectionFlow
                  bookingId={booking.id}
                  stage="DRIVER_HANDOVER"
                  onComplete={async () => {
                    setShowInspection(false);
                    try {
                      await transition('VEHICLE_HANDED_OVER');
                    } catch {
                      /* error shown above */
                    }
                  }}
                  onCancel={() => setShowInspection(false)}
                />
              )}
              {status === 'HANDOVER_PENDING' && !showInspection && (
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => transition('VEHICLE_HANDED_OVER')} disabled={isTransitioning}>
                  {isTransitioning ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><CheckCircle2 size={16} /> Confirm vehicle handover</>}
                </button>
              )}
            </div>
          )}

          {status === 'VEHICLE_HANDED_OVER' && (
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => transition('TRIP_STARTED')} disabled={isTransitioning}>
              {isTransitioning ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Play size={16} /> Start trip</>}
            </button>
          )}

          {inTrip && (
            <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                {isSimulating ? (
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsSimulating(false)}>
                    <Square size={14} /> Stop location simulator
                  </button>
                ) : (
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsSimulating(true)}>
                    <Play size={14} /> Simulate live location
                  </button>
                )}
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => transition('DESTINATION_REACHED')} disabled={isTransitioning}>
                {isTransitioning ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Flag size={16} /> Destination reached</>}
              </button>
            </div>
          )}

          {status === 'DESTINATION_REACHED' && (
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => setShowInspection(true)}>
              <Camera size={16} /> Complete final inspection
            </button>
          )}

          {['FINAL_INSPECTION_PENDING', 'FINAL_INSPECTION_COMPLETED'].includes(status) && (
            <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
              {showInspection && (
                <InspectionFlow
                  bookingId={booking.id}
                  stage="TRIP_COMPLETION"
                  onComplete={async () => {
                    setShowInspection(false);
                    try {
                      await transition('TRIP_COMPLETED');
                      onChanged?.(null);
                    } catch {
                      /* error shown above */
                    }
                  }}
                  onCancel={() => setShowInspection(false)}
                />
              )}
              {!showInspection && (
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => setShowInspection(true)}>
                  <Camera size={16} /> Final inspection
                </button>
              )}
            </div>
          )}

          {['TRIP_COMPLETED', 'REPORT_PROCESSING', 'REPORT_READY'].includes(status) && (
            <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-3)' }}>
                <CheckCircle2 size={28} />
              </div>
              <h5 style={{ marginBottom: 'var(--space-1)' }}>Trip completed</h5>
              <p className="text-sm text-muted" style={{ marginBottom: 'var(--space-4)' }}>
                {status === 'REPORT_READY' ? 'The AI trip report is ready for the customer.' : 'The AI report is being prepared.'}
              </p>
              <Link to="/driver" className="btn btn-primary btn-sm">Back to dashboard</Link>
            </div>
          )}

          {/* Handover summary */}
          {['INSPECTION_COMPLETED', 'HANDOVER_PENDING', 'VEHICLE_HANDED_OVER'].includes(status) && (
            <div style={{ display: 'grid', gap: 'var(--space-2)', marginTop: 'var(--space-4)', backgroundColor: 'var(--color-success-light)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)' }}>
              <p className="text-xs" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-success)' }}>
                <CheckCircle2 size={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} /> Customer inspection: completed · all photos captured
              </p>
              <p className="text-xs" style={{ margin: 0, color: status === 'INSPECTION_COMPLETED' ? 'var(--color-warning)' : 'var(--color-success)', fontWeight: status === 'INSPECTION_COMPLETED' ? 'var(--font-semibold)' : 'var(--font-normal)' }}>
                {status === 'INSPECTION_COMPLETED' ? <>Driver inspection: pending</> : <>Driver inspection: completed ✓</>}
              </p>
              {status === 'VEHICLE_HANDED_OVER' && (
                <p className="text-xs" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-success)' }}>
                  ✓ Vehicle handover complete — customer + driver confirmed
                </p>
              )}
            </div>
          )}

          {/* Odometer hint */}
          {['VEHICLE_HANDED_OVER', 'TRIP_STARTED', 'TRIP_IN_PROGRESS'].includes(status) && (
            <p className="text-xs text-muted" style={{ margin: 'var(--space-3) 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Gauge size={12} /> Start odometer reading recorded during inspection.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
