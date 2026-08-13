export function AdminOverviewPage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin Overview</h1>
        <p className="page-subtitle">Platform metrics and operations.</p>
      </div>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-8)',
        }}
      >
        {[
          { label: 'Active Trips', value: '0', change: '' },
          { label: 'Verified Drivers', value: '0', change: '' },
          { label: 'Total Users', value: '0', change: '' },
          { label: 'Pending Reviews', value: '0', change: '' },
        ].map((stat) => (
          <div key={stat.label} className="card">
            <div className="card-body">
              <p className="text-xs text-muted" style={{ marginBottom: 'var(--space-2)' }}>
                {stat.label}
              </p>
              <p style={{ fontSize: 'var(--text-3xl)', fontWeight: 'var(--font-bold)' }}>
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 'var(--space-6)',
        }}
      >
        <div className="card">
          <div className="card-header">
            <h4>Live Trips</h4>
          </div>
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p className="text-sm text-muted">No active trips at the moment.</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h4>Pending Driver Verifications</h4>
          </div>
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p className="text-sm text-muted">No pending verifications.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
