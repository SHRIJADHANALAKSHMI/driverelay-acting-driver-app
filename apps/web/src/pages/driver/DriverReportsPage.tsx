import { useEffect, useState } from 'react';
import { FileText, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface ReportListItem {
  id: string;
  bookingId: string;
  status: string;
  tripType: string;
  pickupAddress: string;
  destinationAddress: string;
  createdAt: string;
}

export function DriverReportsPage() {
  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: ReportListItem[] }>('/reports')
      .then((res) => setReports(res.data.data))
      .catch(() => setError('Failed to load reports.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading reports…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Trip Reports</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>Reports generated for trips you completed.</p>

      {reports.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<FileText size={26} />}
              title="No reports yet"
              text="AI trip reports for your completed deliveries will appear here."
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {reports.map((r) => (
            <div key={r.id} className="card" style={{ padding: 'var(--space-5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', backgroundColor: r.status === 'READY' ? 'var(--color-success-light)' : 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: r.status === 'READY' ? 'var(--color-success)' : 'var(--color-text-tertiary)', flexShrink: 0 }}>
                  <FileText size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>
                    {r.pickupAddress} → {r.destinationAddress}
                  </p>
                  <p className="text-xs text-muted" style={{ margin: 0 }}>{formatDateTime(r.createdAt)}</p>
                </div>
                <StatusBadge status={r.status} />
                <ChevronRight size={18} style={{ color: 'var(--color-text-tertiary)' }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
