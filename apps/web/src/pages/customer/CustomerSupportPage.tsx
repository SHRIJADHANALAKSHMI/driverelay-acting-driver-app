import { useEffect, useState } from 'react';
import { LifeBuoy, Plus, Loader2, ChevronDown, ChevronUp, X } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState, SuccessBanner } from '../../components/ui/PageState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { timeAgo } from '../../lib/format';

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  bookingId?: string;
  createdAt: string;
}

export function CustomerSupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: Ticket[] }>('/support');
      setTickets(res.data.data);
    } catch {
      setError('Failed to load your support tickets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    if (subject.trim().length < 3 || description.trim().length < 10) return;
    setIsSaving(true);
    setError('');
    try {
      await api.post('/support', { subject: subject.trim(), description: description.trim() });
      setSuccess('Ticket created. Our team will get back to you soon.');
      setShowForm(false);
      setSubject('');
      setDescription('');
      load();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not create the ticket.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingState label="Loading support…" />;
  if (error && tickets.length === 0) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h3 style={{ marginBottom: 'var(--space-1)' }}>Support</h3>
          <p className="text-sm">We're here for every trip, start to finish.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? <X size={16} /> : <Plus size={16} />} {showForm ? 'Close' : 'New ticket'}
        </button>
      </div>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
          <div className="card-header">
            <h5 style={{ margin: 0 }}>Create a support ticket</h5>
          </div>
          <div className="card-body">
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <label className="label">Subject</label>
              <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Issue with my last trip" />
            </div>
            <div style={{ marginBottom: 'var(--space-5)' }}>
              <label className="label">Describe the issue</label>
              <textarea className="input" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell us what happened. Include booking details if relevant." />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={submit} disabled={isSaving || subject.trim().length < 3 || description.trim().length < 10}>
              {isSaving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Submit ticket'}
            </button>
          </div>
        </div>
      )}

      {tickets.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<LifeBuoy size={26} />}
              title="No support tickets"
              text="If you need help with a booking, inspection or report, create a ticket and we'll respond."
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {tickets.map((t) => (
            <div key={t.id} className="card">
              <button
                style={{ width: '100%', textAlign: 'left', padding: 'var(--space-5)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}
                onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
              >
                <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--gray-100)', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <LifeBuoy size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{t.subject}</p>
                  <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                    {t.id.slice(0, 8).toUpperCase()} · {timeAgo(t.createdAt)} · Priority: {t.priority}
                  </p>
                </div>
                <StatusBadge status={t.status} />
                {expandedId === t.id ? <ChevronUp size={18} style={{ color: 'var(--color-text-tertiary)' }} /> : <ChevronDown size={18} style={{ color: 'var(--color-text-tertiary)' }} />}
              </button>
              {expandedId === t.id && (
                <div style={{ padding: '0 var(--space-5) var(--space-5)', borderTop: '1px solid var(--color-border-light)' }}>
                  <p className="text-sm" style={{ margin: 'var(--space-4) 0 0', whiteSpace: 'pre-wrap' }}>{t.description}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
