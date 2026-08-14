import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, CalendarPlus, Route, ShieldCheck, FileText, ChevronRight, LifeBuoy, MapPin, Star, Navigation } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import type { BookingDTO, VehicleDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { greeting, formatINR, timeAgo } from '../../lib/format';

interface ReportListItem {
  id: string;
  bookingId: string;
  status: string;
  pickupAddress: string;
  destinationAddress: string;
  createdAt: string;
}

export function CustomerHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeBooking, setActiveBooking] = useState<BookingDTO | null>(null);
  const [vehicles, setVehicles] = useState<VehicleDTO[]>([]);
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [bookingRes, vehicleRes, reportRes] = await Promise.all([
        api.get<{ data: BookingDTO | null }>('/bookings/active/customer').catch(() => null),
        api.get<{ data: VehicleDTO[] }>('/vehicles').catch(() => null),
        api.get<{ data: ReportListItem[] }>('/reports').catch(() => null),
      ]);
      setActiveBooking(bookingRes?.data.data ?? null);
      setVehicles(vehicleRes?.data.data ?? []);
      setReports(reportRes?.data.data ?? []);
    } catch {
      setError('Failed to load your dashboard. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) return <LoadingState label="Loading your dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const firstName = user?.firstName || 'there';

  return (
    <div>
      {/* Greeting */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', letterSpacing: '-0.02em' }}>{greeting()}, {firstName}</h1>
        <p className="text-sm" style={{ marginTop: 'var(--space-1)' }}>
          Where should your vehicle go today?
        </p>
      </div>

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
        <button
          className="card"
          style={{ textAlign: 'left', padding: 'var(--space-5)', cursor: 'pointer', transition: 'all var(--transition-base)', border: '1px solid var(--color-border)' }}
          onClick={() => navigate('/dashboard/book?type=VEHICLE_DELIVERY')}
          id="quick-delivery"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-accent-light)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Car size={20} />
            </div>
            <div>
              <h5 style={{ margin: 0 }}>Vehicle Delivery</h5>
              <p className="text-xs text-muted" style={{ margin: 0 }}>We drive your car to its destination</p>
            </div>
          </div>
          <span className="badge badge-accent">Book now</span>
        </button>

        <button
          className="card"
          style={{ textAlign: 'left', padding: 'var(--space-5)', cursor: 'pointer', transition: 'all var(--transition-base)', border: '1px solid var(--color-border)' }}
          onClick={() => navigate('/dashboard/book?type=PERSONAL_DRIVER')}
          id="quick-driver"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--gray-100)', color: 'var(--color-text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CalendarPlus size={20} />
            </div>
            <div>
              <h5 style={{ margin: 0 }}>Personal Driver</h5>
              <p className="text-xs text-muted" style={{ margin: 0 }}>A verified driver for your journey</p>
            </div>
          </div>
          <span className="badge badge-neutral">Book now</span>
        </button>
      </div>

      {/* Current / Upcoming trip */}
      {activeBooking ? (
        <div className="card" style={{ marginBottom: 'var(--space-6)', borderLeft: '4px solid var(--color-accent)' }}>
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <h4 style={{ margin: 0 }}>
                {activeBooking.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}
              </h4>
              <StatusBadge status={activeBooking.status} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <MapPin size={16} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                  <span className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>{activeBooking.pickupAddress}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Navigation size={16} style={{ color: 'var(--color-danger)', flexShrink: 0 }} />
                  <span className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>{activeBooking.destinationAddress}</span>
                </div>
              </div>
            </div>

            {activeBooking.driverName && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)', backgroundColor: 'var(--gray-50)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: 'var(--color-accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-bold)' }}>
                  {activeBooking.driverName.charAt(0)}
                </div>
                <div style={{ flex: 1 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-medium)', color: 'var(--color-text-primary)' }}>
                    {activeBooking.driverName}
                    {activeBooking.driverRating ? (
                      <span className="badge badge-success" style={{ marginLeft: 'var(--space-2)' }}>
                        <Star size={10} fill="currentColor" /> {activeBooking.driverRating.toFixed(1)} · Verified
                      </span>
                    ) : (
                      <span className="badge badge-success" style={{ marginLeft: 'var(--space-2)' }}>Verified ✓</span>
                    )}
                  </p>
                  {activeBooking.plannedDistanceKm ? (
                    <p className="text-xs text-muted" style={{ margin: 0 }}>
                      {activeBooking.plannedDistanceKm} km · {formatINR(activeBooking.estimatedPrice)}
                    </p>
                  ) : null}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <Link to="/dashboard/trip" className="btn btn-primary" style={{ flex: 1 }} id="track-trip">
                <Route size={16} /> Track trip
              </Link>
              {['REQUESTED', 'SEARCHING_DRIVER'].includes(activeBooking.status) && (
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    if (window.confirm('Cancel this booking?')) {
                      api.post(`/bookings/${activeBooking.id}/cancel`, { reason: 'Cancelled from dashboard' })
                        .then(load)
                        .catch(() => window.alert('Could not cancel the booking.'));
                    }
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
              <Route size={20} style={{ color: 'var(--color-text-tertiary)' }} />
              <div>
                <h5 style={{ margin: 0 }}>No active trip</h5>
                <p className="text-xs text-muted" style={{ margin: 0 }}>Book a driver and your live trip will appear here.</p>
              </div>
            </div>
            <Link to="/dashboard/book" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-4)' }}>
              <CalendarPlus size={14} /> Book a driver
            </Link>
          </div>
        </div>
      )}

      {/* My vehicles */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
          <h4 style={{ margin: 0 }}>My Vehicles</h4>
          <Link to="/dashboard/vehicles" className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>Manage</Link>
        </div>
        {vehicles.length === 0 ? (
          <div className="card">
            <div className="card-body">
              <EmptyState
                title="No vehicles yet"
                text="Add your first vehicle to start booking trusted drivers."
                action={<Link to="/dashboard/vehicles" className="btn btn-primary btn-sm">Add a vehicle</Link>}
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {vehicles.slice(0, 3).map((v) => (
              <Link key={v.id} to="/dashboard/vehicles" className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', padding: 'var(--space-4) var(--space-5)', textDecoration: 'none', color: 'inherit' }}>
                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-secondary)' }}>
                  <Car size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                    {v.make} {v.model}
                  </p>
                  <p className="text-xs text-muted" style={{ margin: 0 }}>{v.registrationNumber} · {v.year}</p>
                </div>
                <ChevronRight size={18} style={{ color: 'var(--color-text-tertiary)' }} />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Recent reports */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
          <h4 style={{ margin: 0 }}>Recent Reports</h4>
          <Link to="/dashboard/reports" className="text-sm" style={{ fontWeight: 'var(--font-medium)' }}>View all</Link>
        </div>
        {reports.length === 0 ? (
          <div className="card">
            <div className="card-body">
              <EmptyState
                icon={<FileText size={26} />}
                title="No trip reports yet"
                text="Complete your first trip to receive an AI-assisted vehicle report."
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {reports.slice(0, 2).map((r) => (
              <Link key={r.id} to={`/dashboard/reports/${r.id}`} className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', padding: 'var(--space-4) var(--space-5)', textDecoration: 'none', color: 'inherit' }}>
                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-success-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-success)' }}>
                  <FileText size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                    {r.pickupAddress} → {r.destinationAddress}
                  </p>
                  <p className="text-xs text-muted" style={{ margin: 0 }}>{timeAgo(r.createdAt)}</p>
                </div>
                <StatusBadge status={r.status} />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Trust / support */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-4)' }}>
        <div className="card">
          <div className="card-body" style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}>
            <ShieldCheck size={20} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
            <div>
              <h6 style={{ marginBottom: 'var(--space-1)' }}>Verified drivers only</h6>
              <p className="text-xs">Every driver passes background verification and holds a valid licence.</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}>
            <LifeBuoy size={20} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
            <div>
              <h6 style={{ marginBottom: 'var(--space-1)' }}>Need help?</h6>
              <p className="text-xs">Our support team is here for every trip, start to finish.</p>
              <Link to="/dashboard/support" className="text-xs" style={{ fontWeight: 'var(--font-medium)' }}>Contact support →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
