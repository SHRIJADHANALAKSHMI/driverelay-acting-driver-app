import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function RegisterPage() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'customer' as 'customer' | 'driver',
  });
  
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { registerCustomer, registerDriver } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    try {
      if (form.role === 'customer') {
        await registerCustomer({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          phone: form.phone,
        });
        navigate('/dashboard', { replace: true });
      } else {
        await registerDriver({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          phone: form.phone,
        });
        navigate('/driver', { replace: true });
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create account.');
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
      <div style={{ width: '100%', maxWidth: '440px' }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 'var(--space-2)' }}>
            Create your account
          </h1>
          <p className="text-sm">Join DriveRelay as a customer or driver</p>
        </div>

        {/* Role toggle */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-2)',
            marginBottom: 'var(--space-6)',
            padding: 'var(--space-1)',
            backgroundColor: 'var(--gray-100)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          {(['customer', 'driver'] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setForm({ ...form, role })}
              className={form.role === role ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ flex: 1 }}
              id={`register-role-${role}`}
            >
              {role === 'customer' ? 'I need a driver' : 'I want to drive'}
            </button>
          ))}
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 'var(--space-4)',
              marginBottom: 'var(--space-4)',
            }}
          >
            <div>
              <label htmlFor="register-first-name" className="label">First name</label>
              <input
                id="register-first-name"
                type="text"
                className="input"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
                autoComplete="given-name"
              />
            </div>
            <div>
              <label htmlFor="register-last-name" className="label">Last name</label>
              <input
                id="register-last-name"
                type="text"
                className="input"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                required
                autoComplete="family-name"
              />
            </div>
          </div>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label htmlFor="register-email" className="label">Email</label>
            <input
              id="register-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              autoComplete="email"
            />
          </div>

          <div style={{ marginBottom: 'var(--space-4)' }}>
            <label htmlFor="register-phone" className="label">Phone number</label>
            <input
              id="register-phone"
              type="tel"
              className="input"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              autoComplete="tel"
            />
          </div>

          <div style={{ marginBottom: 'var(--space-6)' }}>
            <label htmlFor="register-password" className="label">Password</label>
            <input
              id="register-password"
              type="password"
              className="input"
              placeholder="Min 8 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: 'var(--space-2)' }}
            id="register-submit"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />}
            Create Account
          </button>
        </form>

        <p className="text-sm" style={{ textAlign: 'center', marginTop: 'var(--space-6)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 'var(--font-medium)' }}>
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
