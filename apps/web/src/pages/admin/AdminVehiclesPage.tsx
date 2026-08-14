import { useEffect, useState } from 'react';
import { Car } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface VehicleRow {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  registrationState: string;
  fuelType: string;
  transmission: string;
  isActive: boolean;
  ownerName: string | null;
  ownerEmail: string | null;
  createdAt: string;
}

export function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: VehicleRow[] }>('/admin/vehicles')
      .then((res) => setVehicles(res.data.data))
      .catch(() => setError('Failed to load vehicles.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading vehicles…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Car size={22} style={{ color: 'var(--color-accent)' }} /> Vehicles
        </h1>
        <p className="page-subtitle">{vehicles.length} registered vehicles</p>
      </div>

      {vehicles.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState title="No vehicles yet" text="Registered customer vehicles will appear here." /></div></div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Registration</th>
                  <th>Details</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Added</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{v.make} {v.model}</p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>{v.year}</p>
                    </td>
                    <td className="text-sm">{v.registrationNumber} · {v.registrationState}</td>
                    <td className="text-sm">{v.color} · {v.fuelType} · {v.transmission}</td>
                    <td>
                      <p className="text-sm" style={{ margin: 0 }}>{v.ownerName ?? '—'}</p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>{v.ownerEmail}</p>
                    </td>
                    <td>{v.isActive ? <span className="badge badge-success">Active</span> : <span className="badge badge-neutral">Inactive</span>}</td>
                    <td className="text-sm">{formatDateTime(v.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
