import { ReactNode } from 'react';
import { Loader2, AlertTriangle, Inbox, CheckCircle2 } from 'lucide-react';

/**
 * Polished skeleton loading state — used across every async page.
 * Renders a page-like set of skeleton blocks with a status label.
 */
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" style={{ padding: 'var(--space-4) 0' }}>
      <div className="sk-block" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="skeleton" style={{ width: '45%', maxWidth: 260, height: 22, marginBottom: 'var(--space-3)' }} />
        <div className="skeleton" style={{ width: '30%', maxWidth: 180, height: 14 }} />
      </div>
      <div className="sk-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        <div className="sk-card skeleton" style={{ height: 110 }} />
        <div className="sk-card skeleton" style={{ height: 110 }} />
        <div className="sk-card skeleton" style={{ height: 110 }} />
      </div>
      <div className="sk-card skeleton" style={{ height: 180 }} />
      <p className="text-sm text-muted" style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}>
        <Loader2 size={14} style={{ animation: 'spin 1s linear infinite', display: 'inline-block', verticalAlign: 'middle', marginRight: 'var(--space-2)' }} />
        {label}
      </p>
    </div>
  );
}

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Something went wrong. Please try again.', onRetry }: ErrorStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-3)',
        padding: 'var(--space-16) var(--space-6)',
        textAlign: 'center',
        maxWidth: 420,
        margin: '0 auto',
      }}
      role="alert"
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AlertTriangle size={24} />
      </div>
      <div>
        <h4 style={{ marginBottom: 'var(--space-1)' }}>Unable to load</h4>
        <p className="text-sm">{message}</p>
      </div>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          backgroundColor: 'var(--gray-100)',
          color: 'var(--color-text-tertiary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto var(--space-4)',
        }}
      >
        {icon ?? <Inbox size={26} />}
      </div>
      <h4 className="empty-state-title">{title}</h4>
      <p className="empty-state-text">{text}</p>
      {action && <div style={{ marginTop: 'var(--space-6)' }}>{action}</div>}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        backgroundColor: 'var(--color-success-light)',
        color: 'var(--color-success-dark)',
        padding: 'var(--space-3) var(--space-4)',
        borderRadius: 'var(--radius-md)',
        fontSize: 'var(--text-sm)',
        fontWeight: 'var(--font-medium)',
        border: '1px solid var(--color-success-light)',
      }}
      role="status"
    >
      <CheckCircle2 size={18} />
      {message}
    </div>
  );
}
