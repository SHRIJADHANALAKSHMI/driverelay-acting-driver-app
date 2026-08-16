import { useEffect, useState } from 'react';
import { Settings, Save, Loader2, ShieldCheck, Gauge, Wallet, Clock, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, SuccessBanner } from '../../components/ui/PageState';

interface SettingsState {
  baseRatePerKm: number;
  minTripPrice: number;
  dispatchWindowMinutes: number;
  maxDispatchCandidates: number;
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: SettingsState }>('/admin/settings');
      setSettings(res.data.data);
    } catch {
      setError('Failed to load platform settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!settings) return;
    setIsSaving(true);
    setError('');
    try {
      const res = await api.put<{ data: SettingsState }>('/admin/settings', settings);
      setSettings(res.data.data);
      setSuccess('Settings saved and applied to new bookings and dispatch.');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingState label="Loading platform settings…" />;
  if (error && !settings) return <ErrorState message={error} onRetry={load} />;
  if (!settings) return null;

  const setNum = (key: keyof SettingsState, raw: string) => {
    const num = Number(raw);
    if (raw !== '' && Number.isFinite(num)) {
      setSettings({ ...settings, [key]: num });
    }
  };

  const field = (key: keyof SettingsState, label: string, hint: string, icon: React.ReactNode) => (
    <div>
      <label className="label">{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <span style={{ color: 'var(--color-text-tertiary)', display: 'inline-flex' }}>{icon}</span>
        <input
          className="input"
          type="number"
          min={1}
          step="1"
          value={settings[key]}
          onChange={(e) => setNum(key, e.target.value)}
          aria-label={label}
        />
      </div>
      <p className="text-xs text-muted" style={{ marginTop: 'var(--space-1)' }}>{hint}</p>
    </div>
  );

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Settings size={22} style={{ color: 'var(--color-accent)' }} /> Platform Settings
        </h1>
        <p className="page-subtitle">Operational configuration for pricing, dispatch and reports. Changes apply to new bookings immediately.</p>
      </div>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger-dark)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Wallet size={16} style={{ color: 'var(--color-accent)' }} /> Pricing
          </h5>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-4)' }}>
          {field('baseRatePerKm', 'Base rate (₹ / km)', 'Used to estimate fares from pickup-to-destination distance.', <Gauge size={16} />)}
          {field('minTripPrice', 'Minimum trip price (₹)', 'Floors the estimated fare for very short trips.', <Wallet size={16} />)}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Clock size={16} style={{ color: 'var(--color-accent)' }} /> Dispatch
          </h5>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-4)' }}>
          {field('dispatchWindowMinutes', 'Offer window (minutes)', 'How long a driver has to respond before the offer expires.', <Clock size={16} />)}
          {field('maxDispatchCandidates', 'Candidates per booking', 'How many ranked drivers are notified for each booking.', <Users size={16} />)}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header">
          <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <ShieldCheck size={16} style={{ color: 'var(--color-success)' }} /> Trip & inspection rules
          </h5>
        </div>
        <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start', padding: 'var(--space-3) var(--space-4)', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
            <ShieldCheck size={16} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: 2 }} />
            <p className="text-sm" style={{ margin: 0 }}>
              Vehicle inspection is always required before a trip, the odometer reading is confirmed as part of the inspection,
              and AI reports publish automatically when analysis completes. These rules are enforced by the booking state machine.
            </p>
          </div>
        </div>
      </div>

      <button className="btn btn-primary" onClick={save} disabled={isSaving}>
        {isSaving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Save size={16} /> Save settings</>}
      </button>
    </div>
  );
}
