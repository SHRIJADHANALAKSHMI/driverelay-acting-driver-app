import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface DisputeRow {
  bookingId: string;
  tripType: string;
  status: string;
  pickupAddress: string;
  destinationAddress: string;
  cancellationReason: string | null;
  updatedAt: string;
  tickets: Array<{ id: string; subject: string; status: string; priority: string; createdAt: string }>;
}

export function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<DisputeRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolution, setResolution] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: DisputeRow[] }>('/admin/disputes');
      setDisputes(res.data.data);
    } catch {
      setError('Failed to load disputes.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resolve = async (bookingId: string) => {
    if (!resolution.trim()) return;
    setResolving(bookingId);
    try {
      await api.post(`/admin/disputes/${bookingId}/resolve`, { resolution: resolution.trim() });
      setResolution('');
      setExpanded(null);
      await load();
    } catch (err: any) {
      window.alert(err.response?.data?.error?.message || 'Could not resolve the dispute.');
    } finally {
      setResolving(null);
    }
  };

  if (isLoading) return <LoadingState label="Loading disputes…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <AlertTriangle size={22} style={{ color: 'var(--color-danger)' }} /> Disputes
        </h1>
        <p className="page-subtitle">{disputes.length} open dispute{disputes.length === 1 ? '' : 's'}</p>
      </div>

      {disputes.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState title="No disputes" text="Disputed trips and their support tickets will appear here." /></div></div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {disputes.map((d) => (
            <div key={d.bookingId} className="card" style={{ borderLeft: '4px solid var(--color-danger)' }}>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-2)' }}>
                  <div>
                    <h5 style={{ margin: 0 }}>Booking {d.bookingId.slice(0, 8).toUpperCase()}</h5>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>
                      {d.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'} · Updated {formatDateTime(d.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <p className="text-sm" style={{ marginBottom: 'var(--space-3)' }}>
                  {d.pickupAddress} → {d.destinationAddress}
                </p>
                {d.tickets.length > 0 && (
                  <div style={{ display: 'grid', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                    {d.tickets.map((t) => (
                      <div key={t.id} style={{ backgroundColor: 'var(--gray-50)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                          <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-medium)', color: 'var(--color-text-primary)' }}>{t.subject}</p>
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="text-xs text-muted" style={{ margin: 0 }}>{t.id.slice(0, 8).toUpperCase()} · {t.priority} priority</p>
                      </div>
                    ))}
                  </div>
                )}

                <button className="btn btn-secondary btn-sm" onClick={() => setExpanded(expanded === d.bookingId ? null : d.bookingId)}>
                  {expanded === d.bookingId ? 'Close resolution form' : 'Resolve dispute'}
                </button>

                {expanded === d.bookingId && (
                  <div style={{ marginTop: 'var(--space-3)' }}>
                    <textarea className="input" rows={2} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Resolution notes (shared with both parties)" />
                    <button className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-2)' }} onClick={() => resolve(d.bookingId)} disabled={resolving === d.bookingId || !resolution.trim()}>
                      {resolving === d.bookingId ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <><CheckCircle2 size={14} /> Confirm resolution</>}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
