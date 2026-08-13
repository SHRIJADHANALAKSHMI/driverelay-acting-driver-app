import { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import type { VehicleDTO } from '@driverelay/shared';
import { Loader2, Car, Plus, X } from 'lucide-react';

export function VehicleManager() {
  const [vehicles, setVehicles] = useState<VehicleDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    registrationNumber: '',
    registrationState: '',
    fuelType: 'PETROL' as any,
    transmission: 'MANUAL' as any,
  });

  const fetchVehicles = async () => {
    try {
      setIsLoading(true);
      const res = await api.get<{ data: VehicleDTO[] }>('/vehicles');
      setVehicles(res.data.data);
    } catch (err) {
      console.error('Failed to load vehicles', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    
    try {
      await api.post('/vehicles', form);
      setIsModalOpen(false);
      setForm({
        make: '',
        model: '',
        year: new Date().getFullYear(),
        color: '',
        registrationNumber: '',
        registrationState: '',
        fuelType: 'PETROL',
        transmission: 'MANUAL',
      });
      fetchVehicles();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to add vehicle.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-4)',
        }}
      >
        <h3>Your Vehicles</h3>
        <button 
          className="btn btn-secondary btn-sm" 
          onClick={() => setIsModalOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}
        >
          <Plus size={16} /> Add Vehicle
        </button>
      </div>

      {isLoading ? (
        <div className="card" style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
          <Loader2 size={24} style={{ animation: 'spin 1s linear infinite', margin: '0 auto' }} />
        </div>
      ) : vehicles.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <div className="empty-state-icon"><Car size={24} /></div>
              <h4 className="empty-state-title">No vehicles registered</h4>
              <p className="empty-state-text">
                Add your first vehicle to start booking verified drivers.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {vehicles.map((v) => (
            <div key={v.id} className="card" style={{ padding: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: 0 }}>{v.make} {v.model} <span style={{ color: 'var(--gray-500)', fontSize: 'var(--text-sm)' }}>({v.year})</span></h4>
                <div style={{ color: 'var(--gray-600)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-1)' }}>
                  {v.registrationNumber} • {v.color} • {v.fuelType} • {v.transmission}
                </div>
              </div>
              <div className="badge badge-success">Active</div>
            </div>
          ))}
        </div>
      )}

      {/* Add Vehicle Modal */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', 
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 'var(--space-4)'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Add New Vehicle</h3>
              <button className="btn btn-ghost" style={{ padding: 'var(--space-2)' }} onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 'var(--space-4)' }}>
                {error && (
                  <div style={{ backgroundColor: 'var(--error-50)', color: 'var(--error-600)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)' }}>
                    {error}
                  </div>
                )}
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div>
                    <label className="label">Make</label>
                    <input type="text" className="input" required value={form.make} onChange={(e) => setForm({...form, make: e.target.value})} placeholder="e.g. Honda" />
                  </div>
                  <div>
                    <label className="label">Model</label>
                    <input type="text" className="input" required value={form.model} onChange={(e) => setForm({...form, model: e.target.value})} placeholder="e.g. City" />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div>
                    <label className="label">Year</label>
                    <input type="number" className="input" required min={1990} max={new Date().getFullYear() + 1} value={form.year} onChange={(e) => setForm({...form, year: parseInt(e.target.value)})} />
                  </div>
                  <div>
                    <label className="label">Color</label>
                    <input type="text" className="input" required value={form.color} onChange={(e) => setForm({...form, color: e.target.value})} placeholder="e.g. Silver" />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div>
                    <label className="label">Registration No.</label>
                    <input type="text" className="input" required value={form.registrationNumber} onChange={(e) => setForm({...form, registrationNumber: e.target.value})} placeholder="TN38 XX 1234" style={{ textTransform: 'uppercase' }} />
                  </div>
                  <div>
                    <label className="label">State</label>
                    <input type="text" className="input" required value={form.registrationState} onChange={(e) => setForm({...form, registrationState: e.target.value})} placeholder="Tamil Nadu" />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div>
                    <label className="label">Fuel Type</label>
                    <select className="input" value={form.fuelType} onChange={(e) => setForm({...form, fuelType: e.target.value as any})}>
                      <option value="PETROL">Petrol</option>
                      <option value="DIESEL">Diesel</option>
                      <option value="CNG">CNG</option>
                      <option value="ELECTRIC">Electric</option>
                      <option value="HYBRID">Hybrid</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Transmission</label>
                    <select className="input" value={form.transmission} onChange={(e) => setForm({...form, transmission: e.target.value as any})}>
                      <option value="MANUAL">Manual</option>
                      <option value="AUTOMATIC">Automatic</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: 'var(--space-4)', display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    {isSubmitting && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                    Save Vehicle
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
