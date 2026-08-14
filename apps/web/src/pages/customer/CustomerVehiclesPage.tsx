import { useEffect, useState } from 'react';
import { Car, Plus, Pencil, Trash2, Loader2, X, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { VehicleDTO } from '@driverelay/shared';
import { LoadingState, ErrorState, EmptyState, SuccessBanner } from '../../components/ui/PageState';

interface VehicleForm {
  make: string;
  model: string;
  year: string;
  color: string;
  registrationNumber: string;
  registrationState: string;
  fuelType: string;
  transmission: string;
}

const EMPTY_FORM: VehicleForm = {
  make: '',
  model: '',
  year: '',
  color: '',
  registrationNumber: '',
  registrationState: '',
  fuelType: 'PETROL',
  transmission: 'MANUAL',
};

const FUEL_TYPES = ['PETROL', 'DIESEL', 'CNG', 'ELECTRIC', 'HYBRID'];
const TRANSMISSIONS = ['MANUAL', 'AUTOMATIC'];

export function CustomerVehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VehicleForm>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: VehicleDTO[] }>('/vehicles');
      setVehicles(res.data.data);
    } catch {
      setError('Failed to load your vehicles.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setShowForm(true);
  };

  const openEdit = (v: VehicleDTO) => {
    setEditingId(v.id);
    setForm({
      make: v.make,
      model: v.model,
      year: String(v.year),
      color: v.color,
      registrationNumber: v.registrationNumber,
      registrationState: v.registrationState,
      fuelType: v.fuelType,
      transmission: v.transmission,
    });
    setFormErrors({});
    setShowForm(true);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.make.trim()) errors.make = 'Make is required';
    if (!form.model.trim()) errors.model = 'Model is required';
    const year = Number(form.year);
    if (!form.year || Number.isNaN(year) || year < 1980 || year > new Date().getFullYear() + 1) {
      errors.year = `Enter a year between 1980 and ${new Date().getFullYear() + 1}`;
    }
    if (!form.color.trim()) errors.color = 'Colour is required';
    if (!/^[A-Z0-9\s-]{4,15}$/i.test(form.registrationNumber.trim())) {
      errors.registrationNumber = 'Enter a valid registration number (e.g. TN38 AB 4821)';
    }
    if (!form.registrationState.trim()) errors.registrationState = 'State is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setIsSaving(true);
    setError('');
    try {
      const payload = {
        make: form.make.trim(),
        model: form.model.trim(),
        year: Number(form.year),
        color: form.color.trim(),
        registrationNumber: form.registrationNumber.trim().toUpperCase(),
        registrationState: form.registrationState.trim(),
        fuelType: form.fuelType,
        transmission: form.transmission,
      };
      if (editingId) {
        await api.patch(`/vehicles/${editingId}`, payload);
        setSuccess('Vehicle updated.');
      } else {
        await api.post('/vehicles', payload);
        setSuccess('Vehicle added.');
      }
      setShowForm(false);
      load();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not save the vehicle.');
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (v: VehicleDTO) => {
    if (!window.confirm(`Remove ${v.make} ${v.model} (${v.registrationNumber})? You can still see its trip history.`)) return;
    try {
      await api.delete(`/vehicles/${v.id}`);
      setSuccess('Vehicle removed.');
      load();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not remove the vehicle.');
    }
  };

  if (isLoading) return <LoadingState label="Loading your vehicles…" />;
  if (error && vehicles.length === 0) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h3 style={{ marginBottom: 'var(--space-1)' }}>My Vehicles</h3>
          <p className="text-sm">Manage the vehicles you book trips for.</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd} id="add-vehicle">
          <Plus size={16} /> Add vehicle
        </button>
      </div>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0 }}>{editingId ? 'Edit vehicle' : 'Add a vehicle'}</h4>
            <button className="icon-btn" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18} /></button>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)' }}>
              <div>
                <label className="label">Make</label>
                <input className={`input ${formErrors.make ? 'input-error' : ''}`} value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} placeholder="Hyundai" />
                {formErrors.make && <p className="field-error">{formErrors.make}</p>}
              </div>
              <div>
                <label className="label">Model</label>
                <input className={`input ${formErrors.model ? 'input-error' : ''}`} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Creta" />
                {formErrors.model && <p className="field-error">{formErrors.model}</p>}
              </div>
              <div>
                <label className="label">Year</label>
                <input type="number" className={`input ${formErrors.year ? 'input-error' : ''}`} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="2021" />
                {formErrors.year && <p className="field-error">{formErrors.year}</p>}
              </div>
              <div>
                <label className="label">Colour</label>
                <input className={`input ${formErrors.color ? 'input-error' : ''}`} value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="Silver" />
                {formErrors.color && <p className="field-error">{formErrors.color}</p>}
              </div>
              <div>
                <label className="label">Registration number</label>
                <input className={`input ${formErrors.registrationNumber ? 'input-error' : ''}`} value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })} placeholder="TN38 AB 4821" style={{ textTransform: 'uppercase' }} />
                {formErrors.registrationNumber && <p className="field-error">{formErrors.registrationNumber}</p>}
              </div>
              <div>
                <label className="label">Registration state</label>
                <input className={`input ${formErrors.registrationState ? 'input-error' : ''}`} value={form.registrationState} onChange={(e) => setForm({ ...form, registrationState: e.target.value })} placeholder="Tamil Nadu" />
                {formErrors.registrationState && <p className="field-error">{formErrors.registrationState}</p>}
              </div>
              <div>
                <label className="label">Fuel type</label>
                <select className="input" value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })}>
                  {FUEL_TYPES.map((f) => <option key={f} value={f}>{f.charAt(0) + f.slice(1).toLowerCase()}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Transmission</label>
                <select className="input" value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })}>
                  {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button className="btn btn-secondary" onClick={() => setShowForm(false)} disabled={isSaving}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={save} disabled={isSaving}>
                {isSaving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><CheckCircle2 size={16} /> {editingId ? 'Save changes' : 'Add vehicle'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {vehicles.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<Car size={26} />}
              title="No vehicles yet"
              text="Add your first vehicle to start booking trusted drivers."
              action={<button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Add your first vehicle</button>}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {vehicles.map((v) => (
            <div key={v.id} className="card">
              <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-secondary)', flexShrink: 0 }}>
                  <Car size={24} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                    {v.make} {v.model} <span className="text-xs text-muted">· {v.year}</span>
                  </p>
                  <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                    {v.registrationNumber} · {v.color} · {v.fuelType} · {v.transmission}
                  </p>
                </div>
                {!v.isActive && <span className="badge badge-neutral">Inactive</span>}
                <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                  <button className="icon-btn" onClick={() => openEdit(v)} aria-label={`Edit ${v.make} ${v.model}`}><Pencil size={16} /></button>
                  <button className="icon-btn" style={{ color: 'var(--color-danger)' }} onClick={() => remove(v)} aria-label={`Remove ${v.make} ${v.model}`}><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
