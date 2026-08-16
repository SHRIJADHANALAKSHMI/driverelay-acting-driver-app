import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Wallet, Star, CheckCircle2, XCircle, Camera } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState } from '../../components/ui/PageState';
import { formatINR } from '../../lib/format';

interface Analytics {
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  avgRating: number;
  verifiedDriverCount: number;
  inspectionsCompleted: number;
  monthly: Array<{ month: string; bookings: number; completed: number; revenue: number }>;
  tripTypeCounts: Record<string, number>;
  findingTypes: Record<string, number>;
}

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'May', '06': 'Jun',
  '07': 'Jul', '08': 'Aug', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

export function AdminAnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: Analytics }>('/admin/analytics')
      .then((res) => setData(res.data.data))
      .catch(() => setError('Failed to load analytics.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading analytics…" />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const maxBookings = Math.max(1, ...data.monthly.map((m) => m.bookings));
  const totalFindings = Object.values(data.findingTypes).reduce((a, b) => a + b, 0);

  const cards = [
    { label: 'Total revenue', value: formatINR(data.totalRevenue), icon: <Wallet size={20} />, color: 'var(--color-success)' },
    { label: 'Total bookings', value: String(data.totalBookings), icon: <BarChart3 size={20} />, color: 'var(--color-accent)' },
    { label: 'Completed', value: String(data.completedBookings), icon: <CheckCircle2 size={20} />, color: 'var(--color-success)' },
    { label: 'Cancelled', value: String(data.cancelledBookings), icon: <XCircle size={20} />, color: 'var(--color-danger)' },
    { label: 'Avg driver rating', value: data.avgRating > 0 ? data.avgRating.toFixed(1) : '—', icon: <Star size={20} />, color: 'var(--color-warning)' },
    { label: 'Verified drivers', value: String(data.verifiedDriverCount), icon: <TrendingUp size={20} />, color: 'var(--color-info)' },
    { label: 'Inspections completed', value: String(data.inspectionsCompleted), icon: <Camera size={20} />, color: 'var(--color-accent)' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <BarChart3 size={22} style={{ color: 'var(--color-accent)' }} /> Analytics
        </h1>
        <p className="page-subtitle">Platform performance and usage.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                <span className="text-xs text-muted">{c.label}</span>
                <span style={{ color: c.color }}>{c.icon}</span>
              </div>
              <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>{c.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 'var(--space-6)' }}>
        {/* Monthly bookings bar chart */}
        <div className="card">
          <div className="card-header"><h5 style={{ margin: 0 }}>Monthly bookings</h5></div>
          <div className="card-body">
            {data.monthly.length === 0 ? (
              <p className="text-sm text-muted" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>No booking data yet.</p>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-3)', height: 180 }}>
                {data.monthly.map((m) => {
                  const month = m.month.slice(5);
                  return (
                    <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <span className="text-xs text-muted">{m.bookings}</span>
                      <div style={{ width: '100%', maxWidth: 40, height: `${Math.max(4, (m.bookings / maxBookings) * 120)}px`, backgroundColor: 'var(--color-accent)', borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0' }} />
                      <span className="text-xs text-muted">{MONTH_LABELS[month] ?? month}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Trip type split */}
        <div className="card">
          <div className="card-header"><h5 style={{ margin: 0 }}>Trip types</h5></div>
          <div className="card-body" style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {Object.entries(data.tripTypeCounts).length === 0 ? (
              <p className="text-sm text-muted" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>No trips yet.</p>
            ) : (
              Object.entries(data.tripTypeCounts).map(([type, count]) => (
                <div key={type}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                    <span className="text-sm">{type === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'}</span>
                    <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{count}</span>
                  </div>
                  <div style={{ height: 8, backgroundColor: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${(count / Math.max(1, data.totalBookings)) * 100}%`, backgroundColor: 'var(--color-accent)' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* AI finding types */}
        <div className="card">
          <div className="card-header"><h5 style={{ margin: 0 }}>AI comparison outcomes</h5></div>
          <div className="card-body" style={{ display: 'grid', gap: 'var(--space-2)' }}>
            {totalFindings === 0 ? (
              <p className="text-sm text-muted" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>No AI findings yet.</p>
            ) : (
              Object.entries(data.findingTypes).map(([type, count]) => (
                <div key={type} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-sm">{type.replace(/_/g, ' ').toLowerCase()}</span>
                  <span className="text-sm" style={{ fontWeight: 'var(--font-semibold)' }}>{count}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
