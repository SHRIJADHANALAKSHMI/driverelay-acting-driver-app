import { Car, Navigation } from 'lucide-react';

/**
 * Full-screen "Finding driver" state — DriveRelay adaptation of the ResQNow
 * FindingTechnician radar experience, with dispatch language instead of
 * roadside-assistance language.
 */
export function FindingDriver({ subtitle = 'Matching you with the nearest verified driver…' }: { subtitle?: string }) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        overflow: 'hidden',
        backgroundColor: 'var(--color-surface)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border)',
      }}
    >
      {/* Map grid background */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.04) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'radial-gradient(ellipse 90% 90% at 50% 45%, #000 20%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 50% 45%, #000 20%, transparent 80%)',
        }}
      />

      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'var(--space-8)', textAlign: 'center' }}>
        <div style={{ position: 'relative', width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Pulsing rings */}
          <div className="dr-find-ring" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid var(--color-accent)', opacity: 0.5, animation: 'dr-ring 2.8s cubic-bezier(0.25, 0.8, 0.25, 1) infinite' }} />
          <div className="dr-find-ring" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid var(--color-accent)', opacity: 0.3, animation: 'dr-ring 2.8s cubic-bezier(0.25, 0.8, 0.25, 1) infinite 1.4s' }} />

          {/* Center vehicle puck */}
          <div style={{
            position: 'relative',
            width: 110,
            height: 110,
            borderRadius: '50%',
            backgroundColor: '#fff',
            border: '1px solid var(--color-border)',
            boxShadow: '0 20px 40px -12px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'dr-float 4s ease-in-out infinite',
          }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Car size={38} style={{ color: 'var(--color-text-primary)' }} strokeWidth={1.5} />
            </div>
            <span style={{ position: 'absolute', top: 12, right: 14, width: 10, height: 10, borderRadius: '50%', backgroundColor: 'var(--color-success)', border: '2px solid #fff' }} />
          </div>
        </div>

        <h3 style={{ marginTop: 'var(--space-6)', fontSize: 'var(--text-xl)' }}>Finding your driver</h3>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-3)', backgroundColor: '#fff', border: '1px solid var(--color-border)', padding: 'var(--space-2) var(--space-4)', borderRadius: 'var(--radius-full)' }}>
          <Navigation size={14} style={{ color: 'var(--color-accent)' }} />
          <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{subtitle}</span>
        </div>
      </div>

      <style>{`
        @keyframes dr-ring {
          0% { transform: scale(0.75); opacity: 0.6; }
          100% { transform: scale(2.1); opacity: 0; }
        }
        @keyframes dr-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
