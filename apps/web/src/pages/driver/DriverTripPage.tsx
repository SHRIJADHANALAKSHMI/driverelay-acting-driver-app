import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Route } from 'lucide-react';
import { api } from '../../lib/api';
import type { BookingDTO } from '@driverelay/shared';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { DriverActiveTrip } from './components/DriverActiveTrip';

export function DriverTripPage() {
  const [activeTrip, setActiveTrip] = useState<BookingDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: BookingDTO | null }>('/bookings/active');
      setActiveTrip(res.data.data);
    } catch {
      setError('Failed to load your current trip.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (isLoading) return <LoadingState label="Loading your trip…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (!activeTrip) {
    return (
      <div className="card">
        <div className="card-body">
          <EmptyState
            icon={<Route size={26} />}
            title="No active trip"
            text="Accepted bookings and their navigation, inspection and handover steps will appear here."
            action={<Link to="/driver" className="btn btn-primary btn-sm">Go to dashboard</Link>}
          />
        </div>
      </div>
    );
  }

  return <DriverActiveTrip activeTrip={activeTrip} onChanged={(b) => setActiveTrip(b)} />;
}
