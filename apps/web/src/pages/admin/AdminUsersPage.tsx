import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/PageState';
import { formatDateTime } from '../../lib/format';

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  roles: string[];
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ data: UserRow[] }>('/admin/users')
      .then((res) => setUsers(res.data.data))
      .catch(() => setError('Failed to load users.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingState label="Loading users…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Users size={22} style={{ color: 'var(--color-accent)' }} /> Users
        </h1>
        <p className="page-subtitle">{users.length} registered users</p>
      </div>

      {users.length === 0 ? (
        <div className="card"><div className="card-body"><EmptyState title="No users yet" text="Registered users will appear here." /></div></div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Last login</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <p className="text-sm" style={{ margin: 0, fontWeight: 'var(--font-semibold)', color: 'var(--color-text-primary)' }}>{u.name}</p>
                      <p className="text-xs text-muted" style={{ margin: 0 }}>{u.email} {u.phone ? `· ${u.phone}` : ''}</p>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {u.roles.map((r) => (
                          <span key={r} className={`badge ${r === 'ADMIN' ? 'badge-danger' : r === 'DRIVER' ? 'badge-accent' : 'badge-neutral'}`}>{r}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      {!u.isActive && <span className="badge badge-danger">Suspended</span>}
                      {u.isActive && !u.emailVerified && <span className="badge badge-warning">Email unverified</span>}
                      {u.isActive && u.emailVerified && <span className="badge badge-success">Active</span>}
                    </td>
                    <td className="text-sm">{formatDateTime(u.createdAt)}</td>
                    <td className="text-sm">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}</td>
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
