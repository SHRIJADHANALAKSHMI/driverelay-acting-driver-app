import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Car, CalendarPlus, MapPin, Navigation, ChevronLeft, ChevronRight, Loader2, LocateFixed, CheckCircle2, Clock, Star } from 'lucide-react';
import { api } from '../../lib/api';
import type { VehicleDTO, BookingDTO } from '@driverelay/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/PageState';
import { TripMap } from '../../components/TripMap';
import { FindingDriver } from '../../components/FindingDriver';
import { searchPlaces, getCurrentPosition, haversineKm, type PlaceSuggestion } from '../../lib/geo';
import { formatINR, formatDateTime } from '../../lib/format';

type TripType = 'VEHICLE_DELIVERY' | 'PERSONAL_DRIVER';
type Step = 'type' | 'vehicle' | 'pickup' | 'destination' | 'schedule' | 'review' | 'searching' | 'assigned';

const STEPS: Array<{ id: Step; label: string }> = [
  { id: 'type', label: 'Trip type' },
  { id: 'vehicle', label: 'Vehicle' },
  { id: 'pickup', label: 'Pickup' },
  { id: 'destination', label: 'Destination' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'review', label: 'Review' },
];

const FALLBACK_BASE_RATE = 12;
const FALLBACK_MIN_TRIP_PRICE = 150;

function StepIndicator({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', overflowX: 'auto', paddingBottom: 'var(--space-2)' }}>
      {STEPS.map((s, i) => (
        <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--font-semibold)',
                backgroundColor: i < currentIndex ? 'var(--color-success-light)' : i === currentIndex ? 'var(--color-accent)' : 'var(--gray-100)',
                color: i < currentIndex ? 'var(--color-success)' : i === currentIndex ? '#fff' : 'var(--color-text-tertiary)',
              }}
            >
              {i < currentIndex ? <CheckCircle2 size={14} /> : i + 1}
            </div>
            <span className="text-xs" style={{ fontWeight: i === currentIndex ? 'var(--font-semibold)' : 'var(--font-normal)', color: i === currentIndex ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>
              {s.label}
            </span>
          </div>
          {i < STEPS.length - 1 && <div style={{ width: 16, height: 1, backgroundColor: i < currentIndex ? 'var(--color-success)' : 'var(--color-border)' }} />}
        </div>
      ))}
    </div>
  );
}

function LocationStep({
  title,
  subtitle,
  initialAddress,
  initialLat,
  initialLng,
  onNext,
  onBack,
  showMyLocation,
}: {
  title: string;
  subtitle: string;
  initialAddress?: string;
  initialLat?: number | null;
  initialLng?: number | null;
  onNext: (address: string, lat: number, lng: number) => void;
  onBack: () => void;
  showMyLocation?: boolean;
}) {
  const [query, setQuery] = useState(initialAddress ?? '');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [selected, setSelected] = useState<{ address: string; lat: number; lng: number } | null>(
    initialAddress && initialLat && initialLng ? { address: initialAddress, lat: initialLat, lng: initialLng } : null
  );
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      searchPlaces(query).then(setSuggestions).catch(() => setSuggestions([]));
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  const useMyLocation = async () => {
    setIsLocating(true);
    setError('');
    try {
      const pos = await getCurrentPosition();
      if (!pos) {
        setError('Location access was denied. Please type your address instead.');
        return;
      }
      const results = await searchPlaces(`${pos.lat.toFixed(5)},${pos.lng.toFixed(5)}`);
      const label = results[0]?.label ?? 'My current location';
      setSelected({ address: label, lat: pos.lat, lng: pos.lng });
      setQuery(label);
      setSuggestions([]);
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <div>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>{title}</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-5)' }}>{subtitle}</p>

      <div style={{ marginBottom: 'var(--space-4)' }}>
        <label className="label">Search address</label>
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              className="input"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
              }}
              placeholder="Search a city, area or landmark"
            />
            {suggestions.length > 0 && (
              <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, backgroundColor: '#fff', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 10, maxHeight: 240, overflowY: 'auto' }}>
                {suggestions.map((s) => (
                  <button
                    key={`${s.lat}-${s.lng}-${s.label}`}
                    type="button"
                    style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', width: '100%', padding: 'var(--space-3) var(--space-4)', textAlign: 'left', fontSize: 'var(--text-sm)' }}
                    onClick={() => {
                      setSelected({ address: s.label, lat: s.lat, lng: s.lng });
                      setQuery(s.label);
                      setSuggestions([]);
                    }}
                  >
                    <MapPin size={14} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {showMyLocation && (
            <button type="button" className="btn btn-secondary" onClick={useMyLocation} disabled={isLocating} aria-label="Use my location">
              {isLocating ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <LocateFixed size={16} />}
            </button>
          )}
        </div>
        {error && <p className="field-error">{error}</p>}
      </div>

      {selected && (
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-3)', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)' }}>
            <CheckCircle2 size={16} /> Location selected
          </div>
          <TripMap pickup={showMyLocation ? selected : undefined} destination={!showMyLocation ? selected : undefined} height={200} fitBounds={false} />
        </div>
      )}

      <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
        <button className="btn btn-ghost" onClick={onBack}><ChevronLeft size={16} /> Back</button>
        <button
          className="btn btn-primary"
          style={{ flex: 1 }}
          disabled={!selected}
          onClick={() => selected && onNext(selected.address, selected.lat, selected.lng)}
        >
          Continue <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function CustomerBookPage() {
  const [searchParams] = useSearchParams();
  const initialType = (searchParams.get('type') as TripType) || null;

  const [step, setStep] = useState<Step>(initialType ? 'vehicle' : 'type');
  const [tripType, setTripType] = useState<TripType | null>(initialType);
  const [vehicles, setVehicles] = useState<VehicleDTO[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleDTO | null>(null);
  const [pickup, setPickup] = useState<{ address: string; lat: number; lng: number } | null>(null);
  const [destination, setDestination] = useState<{ address: string; lat: number; lng: number } | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<BookingDTO | null>(null);
  const [pricing, setPricing] = useState({ baseRatePerKm: FALLBACK_BASE_RATE, minTripPrice: FALLBACK_MIN_TRIP_PRICE });

  useEffect(() => {
    // Keep client-side estimates in sync with platform pricing settings
    api
      .get<{ data: { baseRatePerKm: number; minTripPrice: number } }>('/platform/config')
      .then((res) => {
        if (res.data?.data) setPricing(res.data.data);
      })
      .catch(() => {
        /* fall back to compiled-in defaults */
      });
  }, []);

  useEffect(() => {
    if (step === 'vehicle') {
      setIsLoadingVehicles(true);
      api
        .get<{ data: VehicleDTO[] }>('/vehicles')
        .then((res) => setVehicles(res.data.data))
        .catch(() => setVehicles([]))
        .finally(() => setIsLoadingVehicles(false));
    }
  }, [step]);

  // Poll booking status while searching / assigned
  useEffect(() => {
    if (step !== 'searching' && step !== 'assigned') return;
    if (!booking) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get<{ data: BookingDTO }>(`/bookings/${booking.id}`);
        setBooking(res.data.data);
        if (res.data.data.status === 'DRIVER_ASSIGNED') {
          setStep('assigned');
          clearInterval(interval);
        }
        if (res.data.data.status === 'CANCELLED') {
          setStep('type');
          setError('The booking could not be matched to a driver. Please try again.');
          clearInterval(interval);
        }
      } catch {
        clearInterval(interval);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [step, booking]);

  const estimate = useMemo(() => {
    if (!pickup || !destination) return null;
    const km = haversineKm(pickup.lat, pickup.lng, destination.lat, destination.lng);
    const price = Math.max(pricing.minTripPrice, Math.round(km * pricing.baseRatePerKm));
    const minutes = Math.round((km / 45) * 60);
    return { km: Math.round(km * 10) / 10, price, minutes };
  }, [pickup, destination, pricing]);

  const submitBooking = async () => {
    if (!tripType || !selectedVehicle || !pickup || !destination) return;
    setIsSubmitting(true);
    setError('');
    try {
      const res = await api.post<{ data: BookingDTO }>('/bookings', {
        vehicleId: selectedVehicle.id,
        tripType,
        pickupAddress: pickup.address,
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        destinationAddress: destination.address,
        destinationLat: destination.lat,
        destinationLng: destination.lng,
        scheduledAt: scheduledAt || undefined,
        notes: notes || undefined,
      });
      setBooking(res.data.data);
      setStep('searching');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not create the booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Searching / assigned states ──
  if (step === 'searching') {
    return (
      <div>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Requesting your driver</h3>
        <FindingDriver />
        <p className="text-sm" style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}>
          <Loader2 size={14} style={{ animation: 'spin 1s linear infinite', display: 'inline-block', marginRight: 'var(--space-1)' }} />
          This usually takes less than a minute…
        </p>
      </div>
    );
  }

  if (step === 'assigned' && booking) {
    return (
      <div>
        <div style={{ textAlign: 'center', padding: 'var(--space-8) 0' }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
            <CheckCircle2 size={36} />
          </div>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>Driver assigned!</h3>
          <p className="text-sm">Your verified driver is on the way to the pickup location.</p>
        </div>

        <div className="card" style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="card-body">
            {booking.driverName && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'var(--color-accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-lg)', fontWeight: 'var(--font-bold)' }}>
                  {booking.driverName.charAt(0)}
                </div>
                <div>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                    {booking.driverName} <span className="badge badge-success" style={{ marginLeft: 'var(--space-1)' }}>Verified</span>
                  </p>
                  {booking.driverRating ? (
                    <p className="text-xs text-muted" style={{ margin: 0 }}>
                      <Star size={10} fill="currentColor" style={{ display: 'inline-block', verticalAlign: 'middle' }} /> {booking.driverRating.toFixed(1)} rating
                    </p>
                  ) : null}
                </div>
              </div>
            )}
            <div style={{ display: 'grid', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <MapPin size={16} style={{ color: 'var(--color-accent)' }} />
                <span className="text-sm">{booking.pickupAddress}</span>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <Navigation size={16} style={{ color: 'var(--color-danger)' }} />
                <span className="text-sm">{booking.destinationAddress}</span>
              </div>
            </div>
            <StatusBadge status={booking.status} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
          <Link to="/dashboard/trip" className="btn btn-primary">Track trip</Link>
          <Link to="/dashboard" className="btn btn-secondary">Back to home</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Book a driver</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-5)' }}>
        A guided, transparent booking for your own car.
      </p>

      {step !== 'type' && <StepIndicator current={step} />}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {/* Step 1 — Trip type */}
      {step === 'type' && (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {(
            [
              { type: 'VEHICLE_DELIVERY' as TripType, title: 'Vehicle Delivery', desc: 'We drive your car to its destination. You hand over the keys, we handle the journey.', icon: <Car size={24} /> },
              { type: 'PERSONAL_DRIVER' as TripType, title: 'Personal Driver', desc: 'A verified driver picks you and your car up, and drives you where you need to go.', icon: <CalendarPlus size={24} /> },
            ]
          ).map((t) => (
            <button
              key={t.type}
              className="card"
              style={{ textAlign: 'left', padding: 'var(--space-6)', cursor: 'pointer', border: '1px solid var(--color-border)', transition: 'all var(--transition-base)' }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
              onClick={() => {
                setTripType(t.type);
                setStep('vehicle');
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-accent-light)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {t.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: 0, marginBottom: 'var(--space-1)' }}>{t.title}</h4>
                  <p className="text-sm" style={{ margin: 0 }}>{t.desc}</p>
                </div>
                <ChevronRight size={20} style={{ color: 'var(--color-text-tertiary)' }} />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Step 2 — Vehicle */}
      {step === 'vehicle' && (
        <div>
          {isLoadingVehicles ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
              <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--color-accent)' }} />
            </div>
          ) : vehicles.length === 0 ? (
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
              {vehicles.map((v) => (
                <button
                  key={v.id}
                  className="card"
                  style={{ textAlign: 'left', padding: 'var(--space-4) var(--space-5)', cursor: 'pointer', border: `1px solid ${selectedVehicle?.id === v.id ? 'var(--color-accent)' : 'var(--color-border)'}`, backgroundColor: selectedVehicle?.id === v.id ? 'var(--color-accent-light)' : '#fff', transition: 'all var(--transition-base)' }}
                  onClick={() => setSelectedVehicle(v)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <Car size={22} style={{ color: 'var(--color-accent)' }} />
                    <div style={{ flex: 1 }}>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                        {v.make} {v.model} <span className="text-xs text-muted">· {v.year}</span>
                      </p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>{v.registrationNumber} · {v.fuelType} · {v.transmission}</p>
                    </div>
                    {selectedVehicle?.id === v.id && <CheckCircle2 size={20} style={{ color: 'var(--color-accent)' }} />}
                  </div>
                </button>
              ))}
            </div>
          )}
          {vehicles.length > 0 && (
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
              <button className="btn btn-ghost" onClick={() => setStep('type')}><ChevronLeft size={16} /> Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={!selectedVehicle} onClick={() => setStep('pickup')}>
                Continue <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 3 — Pickup */}
      {step === 'pickup' && (
        <LocationStep
          title="Where should we pick up the vehicle?"
          subtitle="Choose the pickup location — your home, office or anywhere else."
          showMyLocation
          onNext={(address, lat, lng) => {
            setPickup({ address, lat, lng });
            setStep('destination');
          }}
          onBack={() => setStep('vehicle')}
        />
      )}

      {/* Step 4 — Destination */}
      {step === 'destination' && (
        <LocationStep
          title="Where is the vehicle going?"
          subtitle="Tell us the destination for your vehicle."
          onNext={(address, lat, lng) => {
            setDestination({ address, lat, lng });
            setStep('schedule');
          }}
          onBack={() => setStep('pickup')}
        />
      )}

      {/* Step 5 — Schedule */}
      {step === 'schedule' && (
        <div>
          <h3 style={{ marginBottom: 'var(--space-1)' }}>When should the trip start?</h3>
          <p className="text-sm" style={{ marginBottom: 'var(--space-5)' }}>Pick a date and time, or start as soon as a driver is matched.</p>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label className="label">Start date & time</label>
            <input
              type="datetime-local"
              className="input"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              min={new Date(Date.now() + 3600_000).toISOString().slice(0, 16)}
            />
            <p className="text-xs text-muted" style={{ marginTop: 'var(--space-1)' }}>Leave empty to start immediately.</p>
          </div>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label className="label">Notes for the driver (optional)</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Gated community, parking instructions, contact preference…" />
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button className="btn btn-ghost" onClick={() => setStep('destination')}><ChevronLeft size={16} /> Back</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setStep('review')}>
              Review booking <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 6 — Review */}
      {step === 'review' && tripType && selectedVehicle && pickup && destination && (
        <div>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Review your booking</h3>

          <div style={{ display: 'grid', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
            <div className="card">
              <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-sm text-muted">Trip type</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-sm text-muted">Vehicle</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{selectedVehicle.make} {selectedVehicle.model} · {selectedVehicle.registrationNumber}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                  <span className="text-sm text-muted" style={{ flexShrink: 0 }}>Pickup</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-medium)', textAlign: 'right' }}>{pickup.address}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                  <span className="text-sm text-muted" style={{ flexShrink: 0 }}>Destination</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-medium)', textAlign: 'right' }}>{destination.address}</span>
                </div>
                {scheduledAt && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="text-sm text-muted">Scheduled</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{formatDateTime(new Date(scheduledAt).toISOString())}</span>
                  </div>
                )}
              </div>
            </div>

            {estimate && (
              <div className="card" style={{ borderLeft: '4px solid var(--color-accent)' }}>
                <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="text-sm text-muted">Estimated distance</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{estimate.km} km</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="text-sm text-muted">Estimated duration</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{estimate.minutes} min</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 'var(--space-2)', borderTop: '1px solid var(--color-border-light)' }}>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>Estimated price</span>
                    <span style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-bold)', color: 'var(--color-text-primary)' }}>{formatINR(estimate.price)}</span>
                  </div>
                  <p className="text-xs text-muted" style={{ margin: 0 }}>Final fare is confirmed after the trip based on actual distance.</p>
                </div>
              </div>
            )}

            {pickup && destination && (
              <TripMap pickup={{ lat: pickup.lat, lng: pickup.lng }} destination={{ lat: destination.lat, lng: destination.lng }} height={220} />
            )}
          </div>

          {error && (
            <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button className="btn btn-ghost" onClick={() => setStep('schedule')} disabled={isSubmitting}><ChevronLeft size={16} /> Back</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitBooking} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Clock size={16} /> Request driver</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
