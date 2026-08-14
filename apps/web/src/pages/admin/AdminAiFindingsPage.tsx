import { useEffect, useState } from 'react';
import { Sparkles, AlertTriangle, Info } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface FindingRow {
  id: string;
  bookingId: string;
  category: string;
  resultType: string;
  description: string;
  confidence: number;
  requiresReview: boolean;
  model: string;
  modelVersion: string;
  createdAt: string;
}

const TONES: Record<string, { badge: string; label: string }> = {
  NO_SIGNIFICANT_CHANGE: { badge: 'badge-success', label: 'No significant change' },
  EXISTING_DAMAGE: { badge: 'badge-neutral', label: 'Existing damage' },
  POSSIBLE_NEW_DAMAGE: { badge: 'badge-warning', label: 'Possible new damage' },
  INCONCLUSIVE: { badge: 'badge-neutral', label: 'Inconclusive' },
  RETAKE_REQUIRED: { badge: 'badge-warning', label: 'Retake required' },
};

export function AdminAiFindingsPage() {
  const [findings, setFindings] = useState<FindingRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'REVIEW'>('ALL');

  useEffect(() => {
    api
      .get<{ data: FindingRow[] }>('/admin/ai-findings')
      .then((res) => setFindings(res.data.data))
      .catch(() => setError('Failed to load AI findings.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading AI findings…" />;
  if (error) return <ErrorState message={error} />;

  const visible = filter === 'REVIEW' ? findings.filter((f) => f.requiresReview) : findings;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Sparkles size={22} style={{ color: 'var(--color-accent)' }} /> AI Findings
        </h1>
        <p className="page-subtitle">Visual comparison results from vehicle inspections.</p>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
        <button className={`btn btn-sm ${filter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('ALL')}>All ({findings.length})</button>
        <button className={`btn btn-sm ${filter === 'REVIEW' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('REVIEW')}>
          Needs review ({findings.filter((f) => f.requiresReview).length})
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState icon={<Sparkles size={26} />} title="No AI findings" text="AI comparison results will appear here after trips complete." /></div></div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {visible.map((f) => {
            const meta = TONES[f.resultType] ?? { badge: 'badge-neutral', label: f.resultType };
            return (
              <div key={f.id} className="card">
                <div className="card-body" style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}>
                  <div style={{ flexShrink: 0 }}>
                    {f.requiresReview ? (
                      <AlertTriangle size={18} style={{ color: 'var(--color-warning)' }} />
                    ) : (
                      <Info size={18} style={{ color: 'var(--color-text-tertiary)' }} />
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                        {f.category.replace(/_/g, ' ').toLowerCase()} · Booking {f.bookingId.slice(0, 6).toUpperCase()}
                      </span>
                      <span className={`badge ${meta.badge}`}>{meta.label}</span>
                      {f.requiresReview && <span className="badge badge-warning">Review</span>}
                    </div>
                    <p className="text-sm" style={{ margin: 'var(--space-1) 0 0' }}>{f.description}</p>
                    <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
                      Confidence {Math.round(f.confidence * 100)}% · {f.model} v{f.modelVersion} · {formatDateTime(f.createdAt)}
                    </p>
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
