import { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, FileText, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../lib/api';
import type { DriverProfileDTO } from '@driverelay/shared';
import { LoadingState, ErrorState, SuccessBanner } from '../../components/ui/PageState';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function DriverVerificationPage() {
  const [profile, setProfile] = useState<DriverProfileDTO | null>(null);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data: DriverProfileDTO }>('/drivers/me');
      setProfile(res.data.data);
    } catch {
      setError('Failed to load verification status.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    if (licenseNumber.trim().length < 5) return;
    setIsSubmitting(true);
    setError('');
    try {
      await api.post('/drivers/verification', {
        licenseNumber: licenseNumber.trim().toUpperCase(),
        documentStorageKey: `driver-docs/pending-${Date.now()}.jpg`,
      });
      setSuccess('Verification documents submitted for review.');
      setLicenseNumber('');
      load();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not submit verification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <LoadingState label="Loading verification…" />;
  if (error && !profile) return <ErrorState message={error} onRetry={load} />;
  if (!profile) return null;

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <h3 style={{ marginBottom: 'var(--space-1)' }}>Driver Verification</h3>
      <p className="text-sm" style={{ marginBottom: 'var(--space-6)' }}>
        We verify every driver before they can accept bookings.
      </p>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <ShieldCheck size={18} style={{ color: 'var(--color-accent)' }} /> Profile status
            </h5>
            <p className="text-xs text-muted" style={{ margin: 'var(--space-1) 0 0' }}>
              {profile.verifiedAt ? `Verified on ${new Date(profile.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Not yet verified'}
            </p>
          </div>
          <StatusBadge status={profile.status} />
        </div>
      </div>

      {success && <div style={{ marginBottom: 'var(--space-4)' }}><SuccessBanner message={success} /></div>}
      {error && (
        <div style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {profile.status === 'VERIFIED' && (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
              <CheckCircle2 size={32} />
            </div>
            <h4 style={{ marginBottom: 'var(--space-2)' }}>You're verified</h4>
            <p className="text-sm" style={{ marginBottom: 'var(--space-4)' }}>
              Your licence {profile.licenseNumber} is approved. You can go online and accept bookings.
            </p>
            <a href="/driver/availability" className="btn btn-primary">Go online</a>
          </div>
        </div>
      )}

      {(profile.status === 'PENDING_VERIFICATION' || profile.status === 'REJECTED') && (
        <>
          {profile.licenseNumber ? (
            <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
              <div className="card-body" style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', backgroundColor: 'var(--color-warning-light)', color: 'var(--color-warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-3)' }}>
                  {profile.status === 'REJECTED' ? <XCircle size={28} /> : <FileText size={28} />}
                </div>
                <h5 style={{ marginBottom: 'var(--space-2)' }}>
                  {profile.status === 'REJECTED' ? 'Verification rejected' : 'Documents under review'}
                </h5>
                <p className="text-sm" style={{ margin: 0 }}>
                  Licence {profile.licenseNumber}
                  {profile.status === 'REJECTED'
                    ? '. Please contact support to appeal or resubmit with correct details.'
                    : '. Our team usually reviews within 1–2 business days.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-header">
                <h5 style={{ margin: 0 }}>Submit your licence</h5>
              </div>
              <div className="card-body">
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label className="label">Driver's licence number</label>
                  <input className="input" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())} placeholder="TN 38 20200000000" style={{ textTransform: 'uppercase' }} />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label className="label">Licence photo</label>
                  <div style={{ border: '2px dashed var(--color-border)', padding: 'var(--space-6)', borderRadius: 'var(--radius-md)', textAlign: 'center', backgroundColor: 'var(--gray-50)' }}>
                    <FileText size={24} style={{ color: 'var(--color-text-tertiary)', margin: '0 auto var(--space-2)' }} />
                    <p className="text-xs text-muted" style={{ margin: 0 }}>
                      Upload your licence photo — we'll review it with your documents.
                    </p>
                  </div>
                </div>
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={submit} disabled={isSubmitting || licenseNumber.trim().length < 5}>
                  {isSubmitting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Submit for verification'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
