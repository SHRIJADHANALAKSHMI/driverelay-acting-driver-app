import { VehicleManager } from './components/VehicleManager';
import { BookingManager } from './components/BookingManager';

export function CustomerHomePage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Welcome back</h1>
        <p className="page-subtitle">Here's what's happening with your vehicles.</p>
      </div>

      {/* Current / Next Trip */}
      <BookingManager />

      {/* Your Vehicles */}
      <VehicleManager />

      {/* Previous Reports */}
      <div>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Recent Reports</h3>
        <div className="card">
          <div className="card-body">
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <div className="empty-state-icon">◫</div>
              <h4 className="empty-state-title">No trip reports yet</h4>
              <p className="empty-state-text">
                Completed trip reports with AI vehicle condition analysis will appear here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
