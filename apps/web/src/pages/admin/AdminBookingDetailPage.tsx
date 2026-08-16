import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, XCircle, UserCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState } from '../../components/ui/PageState';
import { formatDateTime, formatINR } from '../../lib/format';

interface BookingDetail {
  id: string;
  customerId: string;
  vehicleId: string;
  driverId: string | null;
  driverName?: string | null;
  driverRating?: number | null;
  vehicleLabel?: string | null;
  customerPhone?: string | null;
  tripType: string;
  status: string;
  pickupAddress: string;
  destinationAddress: string;
  scheduledAt: string | null;
  plannedDistanceKm?: number | null;
  plannedDurationMinutes?: number | null;
  estimatedPrice?: number | null;
  finalPrice?: number | null;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  } | null;
  events: Array<{
    id: string;
    fromState: string;
    toState: string;
    triggeredBy: string;
    metadata: any;
    createdAt: string;
  }>;
  inspections: Array<{
    id: string;
    stage: string;
    isComplete: boolean;
    totalCategories: number;
    completedCategories: string[];
    createdAt: string;
  }>;
}

interface DriverOption {
  id: string;
  name: string;
  status: string;
  isAvailable: boolean;
}

export function AdminBookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Modal / action state
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const [showReassignModal, setShowReassignModal] = useState(false);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: BookingDetail }>(`/admin/bookings/${id}`);
      setBooking(res.data.data);
    } catch {
      setError('Failed to load booking details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const loadDrivers = async () => {
    try {
      const res = await api.get<{ data: any[] }>('/admin/drivers');
      const verified = res.data.data.filter((d) => d.status === 'VERIFIED');
      setDrivers(verified);
      if (verified.length > 0) setSelectedDriverId(verified[0].id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancelBooking = async () => {
    if (!id) return;
    setIsProcessing(true);
    setError('');
    try {
      await api.post(`/admin/bookings/${id}/cancel`, { reason: cancelReason || 'Cancelled by admin override' });
      setActionSuccess('Booking successfully cancelled.');
      setShowCancelModal(false);
      setCancelReason('');
      await load();
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to cancel booking.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReassignDriver = async () => {
    if (!id || !selectedDriverId) return;
    setIsProcessing(true);
    setError('');
    try {
      await api.post(`/admin/bookings/${id}/reassign-driver`, { driverId: selectedDriverId });
      setActionSuccess('Driver successfully reassigned.');
      setShowReassignModal(false);
      await load();
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to reassign driver.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) return <LoadingState label="Loading booking details…" />;
  if (error && !booking) return <ErrorState message={error} onRetry={load} />;
  if (!booking) return <ErrorState message="Booking not found." />;

  const isTerminal = booking.status === 'TRIP_COMPLETED' || booking.status === 'CANCELLED';

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <Link to="/admin/live-trips" className="btn btn-ghost btn-sm" style={{ marginBottom: 'var(--space-2)' }}>
          <ArrowLeft size={14} /> Back to live trips
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>
              Booking #{booking.id.slice(0, 8)}
            </h1>
            <p className="text-xs text-muted" style={{ marginTop: 'var(--space-1)' }}>
              Created on {formatDateTime(booking.createdAt)} · Type: {booking.tripType}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <StatusBadge status={booking.status} />
          </div>
        </div>
      </div>

      {actionSuccess && (
        <div style={{ backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)' }}>
          ✓ {actionSuccess}
        </div>
      )}

      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {/* Admin Action Bar */}
      {!isTerminal && (
        <div className="card" style={{ marginBottom: 'var(--space-6)', borderLeft: '4px solid var(--color-accent)' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <ShieldAlert size={18} style={{ color: 'var(--color-accent)' }} /> Admin Controls & Overrides
            </h4>
          </div>
          <div className="card-body" style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary"
              onClick={() => {
                loadDrivers();
                setShowReassignModal(true);
              }}
            >
              <UserCheck size={16} /> Reassign driver
            </button>
            <button
              className="btn btn-danger"
              onClick={() => setShowCancelModal(true)}
            >
              <XCircle size={16} /> Force cancel booking
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
        {/* Customer & Vehicle Info */}
        <div className="card">
          <div className="card-header">
            <h5 style={{ margin: 0 }}>Customer & Vehicle</h5>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Customer</p>
              <p className="text-sm" style={{ margin: 'var(--space-1) 0 0', fontWeight: 'var(--font-semibold)' }}>
                {booking.customer?.name || 'Customer'}
              </p>
              <p className="text-xs text-muted" style={{ margin: 0 }}>
                {booking.customer?.email} {booking.customer?.phone ? `· ${booking.customer.phone}` : ''}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Vehicle</p>
              <p className="text-sm" style={{ margin: 'var(--space-1) 0 0', fontWeight: 'var(--font-semibold)' }}>
                {booking.vehicleLabel || 'Not specified'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Assigned Driver</p>
              <p className="text-sm" style={{ margin: 'var(--space-1) 0 0', fontWeight: 'var(--font-semibold)', color: booking.driverName ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)' }}>
                {booking.driverName || 'No driver currently assigned'}
              </p>
            </div>
          </div>
        </div>

        {/* Trip Route & Pricing */}
        <div className="card">
          <div className="card-header">
            <h5 style={{ margin: 0 }}>Route & Pricing</h5>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Pickup</p>
              <p className="text-sm" style={{ margin: 'var(--space-1) 0 0' }}>{booking.pickupAddress}</p>
            </div>
            <div>
              <p className="text-xs text-muted" style={{ margin: 0 }}>Destination</p>
              <p className="text-sm" style={{ margin: 'var(--space-1) 0 0' }}>{booking.destinationAddress}</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border-light)', paddingTop: 'var(--space-2)' }}>
              <div>
                <p className="text-xs text-muted" style={{ margin: 0 }}>Estimated Distance</p>
                <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)' }}>
                  {booking.plannedDistanceKm ? `${booking.plannedDistanceKm} km` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted" style={{ margin: 0 }}>Trip Price</p>
                <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-accent)' }}>
                  {formatINR(booking.finalPrice ?? booking.estimatedPrice ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* State Machine Event History */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <h4 style={{ margin: 0 }}>State Machine Transitions & Audit Log</h4>
        </div>
        <div className="card-body">
          {booking.events.length === 0 ? (
            <p className="text-sm text-muted">No state transitions recorded yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
              {booking.events.map((evt) => {
                const meta = typeof evt.metadata === 'object' && evt.metadata !== null ? evt.metadata as Record<string, unknown> : {};
                const isForced = meta.isForcedAdminCancel === true;
                const midWarn = meta.midTripWarning as string | undefined;
                return (
                  <div key={evt.id} style={{ padding: 'var(--space-3)', backgroundColor: isForced ? 'var(--color-warning-light)' : 'var(--gray-50)', borderRadius: 'var(--radius-md)', border: isForced ? '1px solid var(--color-warning)' : '1px solid transparent' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)' }}>
                        {isForced && <span style={{ color: 'var(--color-warning-dark)', marginRight: 'var(--space-1)' }}>⚠ </span>}
                        <span style={{ color: 'var(--color-text-secondary)' }}>{evt.fromState}</span> → <span style={{ color: isForced ? 'var(--color-danger)' : 'var(--color-accent)' }}>{evt.toState}</span>
                        {isForced && <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-warning-dark)', marginLeft: 'var(--space-2)' }}>Admin override</span>}
                      </p>
                      <span className="text-xs text-muted">{formatDateTime(evt.createdAt)}</span>
                    </div>
                    <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                      Triggered by: {evt.triggeredBy}
                    </p>
                    {midWarn && (
                      <p className="text-xs" style={{ margin: 'var(--space-1) 0 0', color: 'var(--color-warning-dark)', fontStyle: 'italic' }}>
                        {midWarn}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div role="dialog" aria-modal="true" aria-label="Force cancel booking" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 'var(--space-4)' }}>
          <div className="card" style={{ width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-header">
              <h4 style={{ margin: 0, color: 'var(--color-danger)' }}>Force Cancel Booking #{booking.id.slice(0, 8)}</h4>
            </div>
            <div className="card-body">
              {['DRIVER_EN_ROUTE','DRIVER_ARRIVED','INSPECTION_PENDING','INSPECTION_COMPLETED',
                'HANDOVER_PENDING','VEHICLE_HANDED_OVER','TRIP_STARTED','TRIP_IN_PROGRESS',
                'TRIP_PAUSED','DESTINATION_REACHED','FINAL_INSPECTION_PENDING','FINAL_INSPECTION_COMPLETED'
              ].includes(booking.status) && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)', backgroundColor: 'var(--color-warning-light)', border: '1px solid var(--color-warning)', borderRadius: 'var(--radius-md)', padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                  <span style={{ color: 'var(--color-warning-dark)', fontSize: 18, flexShrink: 0 }}>⚠</span>
                  <p className="text-xs" style={{ margin: 0, color: 'var(--color-warning-dark)' }}>
                    <strong>Mid-trip override:</strong> Booking is currently in <strong>{booking.status}</strong>. The physical vehicle may already be in transit. Ensure manual reconciliation with the driver before cancelling.
                  </p>
                </div>
              )}
              <p className="text-sm" style={{ marginBottom: 'var(--space-3)' }}>
                This will immediately transition the booking to <strong>CANCELLED</strong> and notify both parties.
              </p>
              <label className="label">Cancellation Reason</label>
              <textarea
                className="input"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for administrative cancellation…"
              />
              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)', justifyContent: 'flex-end' }}>
                <button className="btn btn-secondary" onClick={() => setShowCancelModal(false)} disabled={isProcessing}>Close</button>
                <button className="btn btn-danger" onClick={handleCancelBooking} disabled={isProcessing}>
                  {isProcessing ? 'Processing…' : 'Confirm Force Cancellation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Driver Modal */}
      {showReassignModal && (
        <div role="dialog" aria-modal="true" aria-label="Reassign driver" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 'var(--space-4)' }}>
          <div className="card" style={{ width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-header">
              <h4 style={{ margin: 0 }}>Reassign Driver</h4>
            </div>
            <div className="card-body">
              <p className="text-sm" style={{ marginBottom: 'var(--space-3)' }}>
                Select a verified driver to immediately assign to this trip:
              </p>
              <label className="label">Select Driver</label>
              <select className="input" value={selectedDriverId} onChange={(e) => setSelectedDriverId(e.target.value)}>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {d.isAvailable ? '(Online)' : '(Offline)'}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)', justifyContent: 'flex-end' }}>
                <button className="btn btn-secondary" onClick={() => setShowReassignModal(false)} disabled={isProcessing}>Close</button>
                <button className="btn btn-primary" onClick={handleReassignDriver} disabled={isProcessing || !selectedDriverId}>
                  {isProcessing ? 'Reassigning…' : 'Assign Selected Driver'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
