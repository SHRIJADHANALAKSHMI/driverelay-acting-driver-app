import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface InspectionRow {
  id: string;
  bookingId: string;
  stage: string;
  isComplete: boolean;
  completedCategories: string[];
  totalCategories: number;
  vehicleLabel: string | null;
  pickupAddress: string | null;
  destinationAddress: string | null;
  createdAt: string;
  completedAt: string | null;
}

const STAGE_LABELS: Record<string, string> = {
  CUSTOMER_BEFORE_HANDOVER: 'Customer before-handover',
  DRIVER_HANDOVER: 'Driver handover',
  TRIP_COMPLETION: 'Trip completion',
};

export function AdminInspectionsPage() {
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: InspectionRow[] }>('/admin/inspections')
      .then((res) => setInspections(res.data.data))
      .catch(() => setError('Failed to load inspections.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading inspections…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Camera size={22} style={{ color: 'var(--color-accent)' }} /> Inspections
        </h1>
        <p className="page-subtitle">{inspections.length} inspections recorded</p>
      </div>

      {inspections.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState title="No inspections yet" text="Vehicle inspections from bookings will appear here." /></div></div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Stage</th>
                  <th>Vehicle</th>
                  <th>Route</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th>Completed</th>
                </tr>
              </thead>
              <tbody>
                {inspections.map((i) => (
                  <tr key={i.id}>
                    <td className="text-sm">{STAGE_LABELS[i.stage] ?? i.stage}</td>
                    <td className="text-sm">{i.vehicleLabel ?? '—'}</td>
                    <td className="text-sm">{i.pickupAddress ?? '—'}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div style={{ width: 80, height: 6, backgroundColor: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${(i.completedCategories.length / Math.max(1, i.totalCategories)) * 100}%`, backgroundColor: i.isComplete ? 'var(--color-success)' : 'var(--color-accent)' }} />
                        </div>
                        <span className="text-xs text-muted">{i.completedCategories.length}/{i.totalCategories}</span>
                      </div>
                    </td>
                    <td>{i.isComplete ? <span className="badge badge-success">Complete</span> : <span className="badge badge-warning">In progress</span>}</td>
                    <td className="text-sm">{i.completedAt ? formatDateTime(i.completedAt) : '—'}</td>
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
