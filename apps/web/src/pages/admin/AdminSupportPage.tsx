import { useEffect, useState } from 'react';
import { LifeBuoy, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface TicketRow {
  id: string;
  userId: string;
  bookingId: string | null;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
}

export function AdminSupportPage() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: TicketRow[] }>('/admin/support');
      setTickets(res.data.data);
    } catch {
      setError('Failed to load support tickets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      await api.patch(`/admin/support/${id}/status`, { status });
      await load();
    } catch {
      window.alert('Could not update the ticket.');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) return <LoadingState label="Loading support tickets…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const open = tickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS');

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <LifeBuoy size={22} style={{ color: 'var(--color-accent)' }} /> Support Tickets
        </h1>
        <p className="page-subtitle">{open.length} open · {tickets.length} total</p>
      </div>

      {tickets.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState title="No support tickets" text="Customer and driver tickets will appear here." /></div></div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {tickets.map((t) => (
            <div key={t.id} className="card" style={{ borderLeft: `4px solid ${t.status === 'OPEN' ? 'var(--color-warning)' : t.status === 'RESOLVED' ? 'var(--color-success)' : 'var(--color-border)'}` }}>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{t.subject}</p>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>
                      {t.id.slice(0, 8).toUpperCase()} · User {t.userId.slice(0, 8)} · {formatDateTime(t.createdAt)}
                      {t.bookingId ? ` · Booking ${t.bookingId.slice(0, 8).toUpperCase()}` : ''} · Priority {t.priority}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-sm" style={{ margin: 0, marginBottom: 'var(--space-3)' }}>{t.description}</p>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setStatus(t.id, 'IN_PROGRESS')} disabled={busyId === t.id || t.status === 'IN_PROGRESS'}>
                    {busyId === t.id ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : 'Start'}
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={() => setStatus(t.id, 'RESOLVED')} disabled={busyId === t.id || t.status === 'RESOLVED'}>
                    Resolve
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setStatus(t.id, 'CLOSED')} disabled={busyId === t.id || t.status === 'CLOSED'}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
