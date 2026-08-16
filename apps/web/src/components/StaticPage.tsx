import { ReactNode } from 'react';

export function StaticHero({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <section style={{ backgroundColor: 'var(--gray-50)', borderBottom: '1px solid var(--color-border)' }}>
      {/* Only set vertical padding here — horizontal padding comes from .container class.
          Previously had padding: var(--space-16) var(--space-6) which stacked 24px on top
          of the 16px the .container class already applies, making this section narrower/
          misaligned vs every other route. Fixed: paddingTop/Bottom only. */}
      <div className="container" style={{ paddingTop: 'var(--space-16)', paddingBottom: 'var(--space-16)', textAlign: 'center' }}>
        <p className="text-sm" style={{ color: 'var(--color-accent)', fontWeight: 'var(--font-semibold)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-3)' }}>
          {eyebrow}
        </p>
        <h1 style={{ maxWidth: 720, margin: '0 auto var(--space-4)' }}>{title}</h1>
        <p style={{ maxWidth: 560, margin: '0 auto', color: 'var(--color-text-secondary)' }}>{text}</p>
      </div>
    </section>
  );
}

export function StaticSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section">
      <div className="container">
        <h2 style={{ marginBottom: 'var(--space-6)' }}>{title}</h2>
        {/* width: 100% is required: without it, maxWidth on a grid container can produce
            a zero-height layout in WebKit when the parent's width isn't explicitly resolved */}
        <div style={{ display: 'grid', gap: 'var(--space-4)', maxWidth: 760, width: '100%' }}>{children}</div>
      </div>
    </section>
  );
}

export function StaticCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card">
      <div className="card-body">
        <h5 style={{ marginBottom: 'var(--space-2)' }}>{title}</h5>
        {children}
      </div>
    </div>
  );
}
