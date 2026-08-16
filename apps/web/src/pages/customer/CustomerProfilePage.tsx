import { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingState, ErrorState, SuccessBanner } from '../../components/ui/PageState';

interface Profile {
  id: string;
  email: string;
  phone: string | null;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  roles: string[];
  createdAt: string;
}

export function CustomerProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: Profile }>('/users/me');
      setProfile(res.data.data);
      setFirstName(res.data.data.firstName);
      setLastName(res.data.data.lastName);
      setPhone(res.data.data.phone ?? '');
    } catch {
      setError('Failed to load your profile.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      setError('Name fields are required.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      const res = await api.patch<{ data: Profile }>('/users/me', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || undefined,
      });
      setProfile(res.data.data);
      setSuccess('Profile updated.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not update your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingState label="Loading your profile…" />;
  if (error && !profile) return <ErrorState message={error} onRetry={load} />;

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-6)' }}>Profile</h3>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: 'var(--color-accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-bold)' }}>
            {(firstName || profile?.firstName || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h4 style={{ margin: 0 }}>{profile?.firstName} {profile?.lastName}</h4>
            <p className="text-sm text-muted" style={{ margin: 0 }}>{profile?.email}</p>
            <div style={{ display: 'flex', gap: 'var(--space-1)', marginTop: 'var(--space-2)' }}>
              {profile?.roles.map((r) => (
                <span key={r} className="badge badge-accent">{r}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h5 style={{ margin: 0 }}>Personal details</h5>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
            <div>
              <label className="label">First name</label>
              <input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div>
              <label className="label">Last name</label>
              <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
          </div>
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label className="label">Email</label>
            <input className="input" value={profile?.email ?? ''} disabled />
            <p className="text-xs text-muted" style={{ marginTop: 'var(--space-1)' }}>Email is used to sign in and cannot be changed here.</p>
          </div>
          <div style={{ marginBottom: 'var(--space-5)' }}>
            <label className="label">Phone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
          </div>
          <button className="btn btn-primary" onClick={save} disabled={isSaving} style={{ width: '100%' }}>
            {isSaving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <><CheckCircle2 size={16} /> Save changes</>}
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-5)' }}>
        <div className="card-body">
          <h6 style={{ marginBottom: 'var(--space-3)' }}>Account</h6>
          <p className="text-sm text-muted" style={{ marginBottom: 'var(--space-4)' }}>
            Signed in as <strong>{user?.email}</strong> · Member since {profile ? new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : ''}
          </p>
          <button
            className="btn btn-secondary"
            style={{ width: '100%', color: 'var(--color-danger)', borderColor: 'var(--color-danger-light)' }}
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
