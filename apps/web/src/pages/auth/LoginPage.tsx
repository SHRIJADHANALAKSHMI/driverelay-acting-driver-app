import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    try {
      await login({ email, password });
      
      // Determine redirection based on role logic
      // In a real app we might get the user from auth state, but here we can just reload or redirect
      // Wait, we can navigate to dashboard and let the ProtectedRoute redirect if needed, 
      // or we can just go to root and let layout handle it. Let's redirect to /dashboard
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      style={{
        minHeight: 'calc(100vh - var(--header-height))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-8) var(--space-4)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-2)' }}>
            Welcome back
          </h1>
          <p className="text-sm">Sign in to your DriveRelay account</p>
          {searchParams.get('expired') && (
            <div style={{ color: 'var(--error-500)', marginTop: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              Your session has expired. Please sign in again.
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{
              backgroundColor: 'var(--error-50)',
              color: 'var(--error-600)',
              padding: 'var(--space-3)',
              borderRadius: 'var(--radius-md)',
              marginBottom: 'var(--space-4)',
              fontSize: 'var(--text-sm)',
            }}>
              {error}
            </div>
          )}
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label htmlFor="login-email" className="label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div style={{ marginBottom: 'var(--space-6)' }}>
            <label htmlFor="login-password" className="label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: 'var(--space-2)' }}
            id="login-submit"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />}
            Sign in
          </button>
        </form>

        <p
          className="text-sm"
          style={{ textAlign: 'center', marginTop: 'var(--space-6)' }}
        >
          Don't have an account?{' '}
          <Link to="/register" style={{ fontWeight: 'var(--font-medium)' }}>
            Create one
          </Link>
        </p>
      </div>
    </section>
  );
}
