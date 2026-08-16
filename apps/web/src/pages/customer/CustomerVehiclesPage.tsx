import { useEffect, useState } from 'react';
import { Car, Bike, Truck, Sparkles, Plus, Pencil, Trash2, Loader2, X, CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react';
import { api } from '../../lib/api';
import type { VehicleDTO, VehicleType } from '@driverelay/shared';
import { VEHICLE_CATALOG, GENERIC_COLOR_PALETTE } from '@driverelay/shared';
import { LoadingState, ErrorState, EmptyState, SuccessBanner } from '../../components/ui/PageState';

interface VehicleForm {
  vehicleType: VehicleType;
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
  vehicleType: 'CAR',
  make: '',
  model: '',
  year: String(new Date().getFullYear()),
  color: 'Pearl White',
  registrationNumber: '',
  registrationState: 'Tamil Nadu',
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

  // Modal / Wizard state
  const [showForm, setShowForm] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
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
    setWizardStep(1);
    setFormErrors({});
    setShowForm(true);
  };

  const openEdit = (v: VehicleDTO) => {
    setEditingId(v.id);
    setForm({
      vehicleType: v.vehicleType || 'CAR',
      make: v.make,
      model: v.model,
      year: String(v.year),
      color: v.color,
      registrationNumber: v.registrationNumber,
      registrationState: v.registrationState,
      fuelType: v.fuelType,
      transmission: v.transmission,
    });
    setWizardStep(4); // Open directly to details for edit
    setFormErrors({});
    setShowForm(true);
  };

  const validateStep4 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.make.trim()) errors.make = 'Make / Brand is required';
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
    if (!validateStep4()) return;
    setIsSaving(true);
    setError('');
    try {
      const payload = {
        vehicleType: form.vehicleType,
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
        setSuccess('Vehicle updated successfully.');
      } else {
        await api.post('/vehicles', payload);
        setSuccess('Vehicle added successfully.');
      }
      setShowForm(false);
      load();
      setTimeout(() => setSuccess(''), 3500);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not save the vehicle.');
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (v: VehicleDTO) => {
    if (!window.confirm(`Remove ${v.make} ${v.model} (${v.registrationNumber})? You can still view past trip history.`)) return;
    try {
      await api.delete(`/vehicles/${v.id}`);
      setSuccess('Vehicle removed.');
      load();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not remove the vehicle.');
    }
  };

  const currentCategoryData = VEHICLE_CATALOG[form.vehicleType] || VEHICLE_CATALOG.CAR;
  const sampleModels: readonly string[] = (currentCategoryData.sampleModels as Record<string, readonly string[]>)[form.make] || [];

  if (isLoading) return <LoadingState label="Loading your vehicles…" />;
  if (error && vehicles.length === 0) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div>
          <h2 style={{ marginBottom: 'var(--space-1)' }}>My Vehicles</h2>
          <p className="text-sm text-muted">Manage your registered vehicles for personal driver & relocation trips.</p>
        </div>
        <button className="btn btn-customer" onClick={openAdd} id="add-vehicle">
          <Plus size={16} /> Add vehicle
        </button>
      </div>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {/* 4-Step Add Vehicle Wizard */}
      {showForm && (
        <div className="card" style={{ marginBottom: 'var(--space-6)', boxShadow: '0 0 0 2px var(--color-accent-muted), var(--shadow-md)' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--color-accent-light)' }}>
            <div>
              <h4 style={{ margin: 0, color: 'var(--color-accent-dark)' }}>
                {editingId ? 'Edit Vehicle Details' : `Add Vehicle — Step ${wizardStep} of 4`}
              </h4>
              <p className="text-xs text-muted" style={{ margin: 0 }}>
                {wizardStep === 1 && 'Select Vehicle Type'}
                {wizardStep === 2 && `Choose Manufacturer for ${form.vehicleType}`}
                {wizardStep === 3 && `Select or Enter Model for ${form.make}`}
                {wizardStep === 4 && 'Registration & Specification Details'}
              </p>
            </div>
            <button className="icon-btn" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18} /></button>
          </div>

          <div className="card-body">
            {/* Step Indicators */}
            {!editingId && (
              <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
                {[
                  { num: 1, label: 'Type' },
                  { num: 2, label: 'Brand' },
                  { num: 3, label: 'Model' },
                  { num: 4, label: 'Details' },
                ].map((s) => (
                  <div
                    key={s.num}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: 'var(--space-2)',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: wizardStep === s.num ? 'var(--color-accent)' : wizardStep > s.num ? 'var(--color-accent-muted)' : 'var(--gray-100)',
                      color: wizardStep === s.num ? '#fff' : wizardStep > s.num ? 'var(--color-accent-dark)' : 'var(--color-text-tertiary)',
                      fontWeight: 'var(--font-semibold)',
                      fontSize: 'var(--text-xs)',
                      transition: 'all var(--transition-base)',
                    }}
                  >
                    {s.num}. {s.label}
                  </div>
                ))}
              </div>
            )}

            {/* STEP 1: Vehicle Type */}
            {wizardStep === 1 && (
              <div>
                <p className="text-sm" style={{ marginBottom: 'var(--space-4)', fontWeight: 'var(--font-medium)' }}>
                  What type of vehicle would you like to add?
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--space-3)' }}>
                  {[
                    { type: 'CAR' as VehicleType, label: 'Car / SUV', icon: Car, desc: 'Hatchbacks, Sedans, SUVs' },
                    { type: 'BIKE' as VehicleType, label: 'Two-Wheeler', icon: Bike, desc: 'Motorcycles, Scooters, EVs' },
                    { type: 'COMMERCIAL' as VehicleType, label: 'Commercial', icon: Truck, desc: 'Pickups, Vans, Trucks' },
                    { type: 'OTHER' as VehicleType, label: 'Other', icon: Sparkles, desc: 'Custom / Unlisted vehicles' },
                  ].map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        setForm({ ...form, vehicleType: item.type, make: '', model: '' });
                        setWizardStep(2);
                      }}
                      style={{
                        padding: 'var(--space-4)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: form.vehicleType === item.type ? '0 0 0 2px var(--color-accent-muted), var(--shadow-inset)' : 'var(--shadow-sm)',
                        backgroundColor: form.vehicleType === item.type ? 'var(--color-accent-light)' : '#fff',
                        textAlign: 'center',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                      }}
                    >
                      <item.icon size={28} style={{ color: form.vehicleType === item.type ? 'var(--color-accent)' : 'var(--color-text-secondary)' }} />
                      <span style={{ fontWeight: 'var(--font-semibold)', fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>{item.label}</span>
                      <span className="text-xs text-muted">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: Manufacturer */}
            {wizardStep === 2 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-medium)' }}>
                    Select Manufacturer / Brand:
                  </p>
                  <button className="btn btn-ghost btn-sm" onClick={() => setWizardStep(1)}>
                    <ChevronLeft size={14} /> Change Type ({form.vehicleType})
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--space-2)', maxHeight: 280, overflowY: 'auto', padding: 'var(--space-1)' }}>
                  {currentCategoryData.manufacturers.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setForm({ ...form, make: m, model: '' });
                        setWizardStep(3);
                      }}
                      style={{
                        padding: 'var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        boxShadow: form.make === m ? '0 0 0 2px var(--color-accent-muted), var(--shadow-inset)' : 'var(--shadow-sm)',
                        backgroundColor: form.make === m ? 'var(--color-accent-light)' : '#fff',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 'var(--font-medium)',
                        color: 'var(--color-text-primary)',
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div style={{ marginTop: 'var(--space-4)' }}>
                  <label className="label">Or type custom brand name</label>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <input
                      className="input"
                      value={form.make}
                      onChange={(e) => setForm({ ...form, make: e.target.value })}
                      placeholder="e.g. BYD, Isuzu, Custom Brand"
                    />
                    <button
                      className="btn btn-primary"
                      disabled={!form.make.trim()}
                      onClick={() => setWizardStep(3)}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Model */}
            {wizardStep === 3 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-medium)' }}>
                    Select Model for <strong>{form.make}</strong>:
                  </p>
                  <button className="btn btn-ghost btn-sm" onClick={() => setWizardStep(2)}>
                    <ChevronLeft size={14} /> Change Brand
                  </button>
                </div>

                {sampleModels.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
                    {sampleModels.map((mod) => (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => {
                          setForm({ ...form, model: mod });
                          setWizardStep(4);
                        }}
                        style={{
                          padding: 'var(--space-3)',
                          borderRadius: 'var(--radius-md)',
                          boxShadow: form.model === mod ? '0 0 0 2px var(--color-accent-muted), var(--shadow-inset)' : 'var(--shadow-sm)',
                          backgroundColor: form.model === mod ? 'var(--color-accent-light)' : '#fff',
                          textAlign: 'center',
                          cursor: 'pointer',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'var(--font-medium)',
                          color: 'var(--color-text-primary)',
                        }}
                      >
                        {mod}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <label className="label">Or type specific model / variant</label>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <input
                      className="input"
                      value={form.model}
                      onChange={(e) => setForm({ ...form, model: e.target.value })}
                      placeholder="e.g. Swift ZXi+, Creta SX(O), Thar 4x4"
                    />
                    <button
                      className="btn btn-primary"
                      disabled={!form.model.trim()}
                      onClick={() => setWizardStep(4)}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: Full Details */}
            {wizardStep === 4 && (
              <div>
                {!editingId && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', backgroundColor: 'var(--gray-50)', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-sm)' }}>
                    <span className="text-xs text-muted">
                      Selected: <strong>{form.vehicleType}</strong> · <strong>{form.make}</strong> {form.model}
                    </span>
                    <button className="btn btn-ghost btn-sm" onClick={() => setWizardStep(3)}>
                      Change model
                    </button>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-3)' }}>
                  <div>
                    <label className="label">Make / Brand</label>
                    <input className={`input ${formErrors.make ? 'input-error' : ''}`} value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} placeholder="Hyundai" />
                    {formErrors.make && <p className="field-error">{formErrors.make}</p>}
                  </div>

                  <div>
                    <label className="label">Model</label>
                    <input className={`input ${formErrors.model ? 'input-error' : ''}`} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Creta" />
                    {formErrors.model && <p className="field-error">{formErrors.model}</p>}
                  </div>

                  <div>
                    <label className="label">Manufacturing Year</label>
                    <input type="number" className={`input ${formErrors.year ? 'input-error' : ''}`} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="2023" />
                    {formErrors.year && <p className="field-error">{formErrors.year}</p>}
                  </div>

                  <div>
                    <label className="label">Colour (Curated Palette)</label>
                    <select
                      className="input"
                      value={form.color}
                      onChange={(e) => setForm({ ...form, color: e.target.value })}
                    >
                      {GENERIC_COLOR_PALETTE.map((col) => (
                        <option key={col} value={col}>{col}</option>
                      ))}
                    </select>
                    {formErrors.color && <p className="field-error">{formErrors.color}</p>}
                  </div>

                  <div>
                    <label className="label">Registration Number</label>
                    <input className={`input ${formErrors.registrationNumber ? 'input-error' : ''}`} value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })} placeholder="TN38 AB 4821" style={{ textTransform: 'uppercase' }} />
                    {formErrors.registrationNumber && <p className="field-error">{formErrors.registrationNumber}</p>}
                  </div>

                  <div>
                    <label className="label">Registration State</label>
                    <input className={`input ${formErrors.registrationState ? 'input-error' : ''}`} value={form.registrationState} onChange={(e) => setForm({ ...form, registrationState: e.target.value })} placeholder="Tamil Nadu" />
                    {formErrors.registrationState && <p className="field-error">{formErrors.registrationState}</p>}
                  </div>

                  <div>
                    <label className="label">Fuel Type</label>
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

                <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)', justifyContent: 'flex-end' }}>
                  <button className="btn btn-secondary" onClick={() => setShowForm(false)} disabled={isSaving}>Cancel</button>
                  <button className="btn btn-primary" onClick={save} disabled={isSaving}>
                    {isSaving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><CheckCircle2 size={16} /> {editingId ? 'Save changes' : 'Complete & Add Vehicle'}</>}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Vehicle Cards List */}
      {vehicles.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<Car size={28} />}
              title="No vehicles added yet"
              text="Add your first vehicle with our quick 4-step wizard to book trips."
              action={<button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Add your first vehicle</button>}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {vehicles.map((v) => {
            const isBike = v.vehicleType === 'BIKE';
            const isTruck = v.vehicleType === 'COMMERCIAL';
            return (
              <div key={v.id} className="card" style={{ transition: 'box-shadow var(--transition-base)' }}>
                <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent)', flexShrink: 0 }}>
                    {isBike ? <Bike size={24} /> : isTruck ? <Truck size={24} /> : <Car size={24} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                        {v.make} {v.model}
                      </p>
                      <span className="badge badge-neutral" style={{ fontSize: '10px', textTransform: 'uppercase' }}>
                        {v.vehicleType || 'CAR'}
                      </span>
                    </div>
                    <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                      {v.registrationNumber} · {v.color} · {v.year} · {v.fuelType} · {v.transmission}
                    </p>
                  </div>
                  {!v.isActive && <span className="badge badge-neutral">Inactive</span>}
                  <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                    <button className="icon-btn" onClick={() => openEdit(v)} aria-label={`Edit ${v.make} ${v.model}`}><Pencil size={16} /></button>
                    <button className="icon-btn" style={{ color: 'var(--color-danger)' }} onClick={() => remove(v)} aria-label={`Remove ${v.make} ${v.model}`}><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
