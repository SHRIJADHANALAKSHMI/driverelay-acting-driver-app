import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface ReportRow {
  id: string;
  bookingId: string;
  status: string;
  tripType: string;
  pickupAddress: string;
  destinationAddress: string;
  createdAt: string;
}

export function AdminReportsPage() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: ReportRow[] }>('/admin/reports')
      .then((res) => setReports(res.data.data))
      .catch(() => setError('Failed to load reports.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading reports…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <FileText size={22} style={{ color: 'var(--color-accent)' }} /> Reports
        </h1>
        <p className="page-subtitle">{reports.length} trip reports</p>
      </div>

      {reports.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState title="No reports yet" text="Generated trip reports will appear here." /></div></div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Report</th>
                  <th>Booking</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td className="text-sm">{r.id.slice(0, 8).toUpperCase()}</td>
                    <td className="text-sm">{r.bookingId.slice(0, 8).toUpperCase()}</td>
                    <td className="text-sm">{r.pickupAddress} → {r.destinationAddress}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="text-sm">{formatDateTime(r.createdAt)}</td>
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
