import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../../lib/api';
import type { Notification } from '@driverelay/shared';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { timeAgo } from '../../lib/format';

export function CustomerNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: Notification[] }>('/notifications');
      setNotifications(res.data.data);
    } catch {
      setError('Failed to load notifications.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    load();
  };

  const markRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  if (isLoading) return <LoadingState label="Loading notifications…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h3 style={{ marginBottom: 'var(--space-1)' }}>Notifications</h3>
          <p className="text-sm">{unread > 0 ? `${unread} unread` : 'You’re all caught up'}</p>
        </div>
        {unread > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={markAllRead}>
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <EmptyState
              icon={<Bell size={26} />}
              title="No notifications yet"
              text="Driver updates, trip alerts and AI report notifications will appear here."
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
          {notifications.map((n) => (
            <button
              key={n.id}
              className="card"
              style={{ textAlign: 'left', padding: 'var(--space-4) var(--space-5)', cursor: 'pointer', border: n.isRead ? '1px solid var(--color-border)' : '1px solid var(--color-accent)', backgroundColor: n.isRead ? '#fff' : 'var(--color-accent-light)' }}
              onClick={() => !n.isRead && markRead(n.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)', marginBottom: 'var(--space-1)' }}>
                <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{n.title}</p>
                <span className="text-xs text-muted" style={{ flexShrink: 0 }}>{timeAgo(n.createdAt)}</span>
              </div>
              <p className="text-sm" style={{ margin: 0 }}>{n.body}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
