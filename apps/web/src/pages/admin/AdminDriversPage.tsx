import { useEffect, useState } from 'react';
import { BadgeCheck, XCircle, Loader2, Star, Circle } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface DriverRow {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  licenseNumber: string | null;
  experienceYears: number;
  isAvailable: boolean;
  rating: number;
  completedTrips: number;
  cancellationRate: number;
  verifiedAt: string | null;
  createdAt: string;
  verifications: Array<{ id: string; documentType: string; status: string; rejectionReason: string | null; createdAt: string }>;
}

export function AdminDriversPage() {
  const [drivers, setDrivers] = useState<DriverRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<DriverRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: DriverRow[] }>('/admin/drivers');
      setDrivers(res.data.data);
    } catch {
      setError('Failed to load drivers.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const verify = async (driver: DriverRow, approve: boolean) => {
    setBusyId(driver.id);
    setError('');
    try {
      await api.patch(`/admin/drivers/${driver.id}/verify`, {
        approve,
        ...(approve ? {} : { rejectionReason: rejectReason || undefined }),
      });
      setRejecting(null);
      setRejectReason('');
      await load();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not update driver.');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) return <LoadingState label="Loading drivers…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const pending = drivers.filter((d) => d.status === 'PENDING_VERIFICATION');

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
        <p className="page-subtitle">
          {drivers.length} drivers · {pending.length} pending verification
        </p>
      </div>

      {pending.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-6)', borderLeft: '4px solid var(--color-warning)' }}>
          <div className="card-header">
            <h5 style={{ margin: 0 }}>Pending verifications</h5>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {pending.map((d) => (
              <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3)', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: 'var(--color-accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'var(--font-bold)' }}>
                  {d.name.charAt(0)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{d.name}</p>
                  <p className="text-xs text-muted" style={{ margin: 0 }}>
                    {d.email} · Licence {d.licenseNumber ?? '—'} · {d.experienceYears}y experience · Joined {formatDateTime(d.createdAt)}
                  </p>
                  <p className="text-xs text-muted" style={{ margin: 0 }}>
                    {d.verifications.map((v) => `${v.documentType} (${v.status})`).join(', ') || 'No documents yet'}
                  </p>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => verify(d, true)} disabled={busyId === d.id}>
                  {busyId === d.id ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <><BadgeCheck size={14} /> Approve</>}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setRejecting(d)} disabled={busyId === d.id}>
                  <XCircle size={14} /> Reject
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {rejecting && (
        <div className="card" style={{ marginBottom: 'var(--space-6)', border: '1px solid var(--color-danger)' }}>
          <div className="card-header">
            <h5 style={{ margin: 0 }}>Reject {rejecting.name}'s verification</h5>
          </div>
          <div className="card-body">
            <textarea className="input" rows={2} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason (optional, shared with the driver)" />
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
              <button className="btn btn-secondary" onClick={() => setRejecting(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => verify(rejecting, false)}>Confirm rejection</button>
            </div>
          </div>
        </div>
      )}

      {drivers.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState title="No drivers yet" text="Registered drivers will appear here for verification." />
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>Availability</th>
                  <th>Rating</th>
                  <th>Trips</th>
                  <th>Acceptance</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{d.name}</p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>{d.email}</p>
                    </td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>
                      <span className="badge" style={{ backgroundColor: d.isAvailable ? 'var(--color-success-light)' : 'var(--gray-100)', color: d.isAvailable ? 'var(--color-success)' : 'var(--color-text-tertiary)' }}>
                        <Circle size={8} fill="currentColor" /> {d.isAvailable ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td>{d.rating > 0 ? <span><Star size={12} fill="var(--color-warning)" style={{ color: 'var(--color-warning)' }} /> {d.rating.toFixed(1)}</span> : '—'}</td>
                    <td>{d.completedTrips}</td>
                    <td>{100 - d.cancellationRate}%</td>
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
