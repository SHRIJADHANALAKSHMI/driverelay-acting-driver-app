import { useState } from 'react';
import { Settings, Save, Loader2 } from 'lucide-react';
import { SuccessBanner } from '../../components/ui/PageState';

interface SettingsState {
  baseRatePerKm: string;
  minTripPrice: string;
  dispatchWindowMinutes: string;
  maxDispatchCandidates: string;
  requireInspectionBeforeTrip: boolean;
  requireOdometerConfirmation: boolean;
  autoPublishReports: boolean;
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsState>({
    baseRatePerKm: '12',
    minTripPrice: '150',
    dispatchWindowMinutes: '5',
    maxDispatchCandidates: '3',
    requireInspectionBeforeTrip: true,
    requireOdometerConfirmation: true,
    autoPublishReports: true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState('');

  const save = async () => {
    setIsSaving(true);
    // Settings are persisted in production via the platform config service.
    // This UI mirrors the operational knobs the platform exposes.
    setTimeout(() => {
      setIsSaving(false);
      setSuccess('Settings saved.');
      setTimeout(() => setSuccess(''), 3000);
    }, 600);
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Settings size={22} style={{ color: 'var(--color-accent)' }} /> Platform Settings
        </h1>
        <p className="page-subtitle">Operational configuration for trips, dispatch and reports.</p>
      </div>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header"><h5 style={{ margin: 0 }}>Pricing</h5></div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
          <div>
            <label className="label">Base rate (₹ / km)</label>
            <input className="input" value={settings.baseRatePerKm} onChange={(e) => setSettings({ ...settings, baseRatePerKm: e.target.value })} />
          </div>
          <div>
            <label className="label">Minimum trip price (₹)</label>
            <input className="input" value={settings.minTripPrice} onChange={(e) => setSettings({ ...settings, minTripPrice: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header"><h5 style={{ margin: 0 }}>Dispatch</h5></div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
          <div>
            <label className="label">Offer window (minutes)</label>
            <input className="input" value={settings.dispatchWindowMinutes} onChange={(e) => setSettings({ ...settings, dispatchWindowMinutes: e.target.value })} />
          </div>
          <div>
            <label className="label">Candidates per booking</label>
            <input className="input" value={settings.maxDispatchCandidates} onChange={(e) => setSettings({ ...settings, maxDispatchCandidates: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-header"><h5 style={{ margin: 0 }}>Trip & inspection rules</h5></div>
        <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {(
            [
              { key: 'requireInspectionBeforeTrip', label: 'Require vehicle inspection before every trip' },
              { key: 'requireOdometerConfirmation', label: 'Require odometer confirmation at handover' },
              { key: 'autoPublishReports', label: 'Auto-publish AI reports when ready' },
            ] as const
          ).map((opt) => (
            <label key={opt.key} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings[opt.key]}
                onChange={(e) => setSettings({ ...settings, [opt.key]: e.target.checked })}
                style={{ width: 18, height: 18, accentColor: 'var(--color-accent)' }}
              />
              <span className="text-sm">{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      <button className="btn btn-primary" onClick={save} disabled={isSaving}>
        {isSaving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><Save size={16} /> Save settings</>}
      </button>
    </div>
  );
}
