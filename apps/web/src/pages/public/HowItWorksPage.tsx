export function HowItWorksPage() {
  return (
    <section className="section">
      <div className="container">
        <div style={{ maxWidth: '640px' }}>
          <h1 style={{ marginBottom: 'var(--space-4)' }}>How DriveRelay Works</h1>
          <p style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-12)' }}>
            DriveRelay creates a complete digital chain of trust for every trip — from verified
            driver assignment to AI-generated vehicle condition reports.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
          {[
            {
              num: '01',
              title: 'Register your vehicle',
              desc: 'Add your vehicle details — make, model, registration. Your vehicle stays yours. We just make sure it gets where it needs to go.',
            },
            {
              num: '02',
              title: 'Create a booking',
              desc: 'Select your vehicle, choose pickup and destination. Whether it\'s a city-to-city delivery or a family trip, the process is the same.',
            },
            {
              num: '03',
              title: 'Complete the vehicle inspection',
              desc: 'Our guided photo inspection walks you through capturing standardized photographs tailored to your vehicle type. AI validates image quality in real time.',
            },
            {
              num: '04',
              title: 'Intelligent driver assignment',
              desc: 'Our dispatch engine evaluates available drivers based on distance, rating, reliability, experience, and destination compatibility — not just proximity.',
            },
            {
              num: '05',
              title: 'Verified driver handover',
              desc: 'The assigned driver arrives, performs their own inspection, and both parties confirm the vehicle handover digitally.',
            },
            {
              num: '06',
              title: 'Live trip tracking',
              desc: 'Follow your vehicle in real time. GPS tracking, route progress, ETA, and distance — all visible on your dashboard.',
            },
            {
              num: '07',
              title: 'Final inspection at destination',
              desc: 'Upon arrival, the driver completes a final photo inspection (matching the angles captured at the start). AI compares before and after photographs automatically.',
            },
            {
              num: '08',
              title: 'AI-generated trip report',
              desc: 'Receive a comprehensive report: route analysis, distance reconciliation (GPS vs odometer), vehicle condition comparison, and AI confidence scores.',
            },
          ].map((step) => (
            <div
              key={step.num}
              style={{
                display: 'grid',
                gridTemplateColumns: '60px 1fr',
                gap: 'var(--space-6)',
                paddingBottom: 'var(--space-8)',
                borderBottom: '1px solid var(--color-border-light)',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 'var(--font-bold)',
                  color: 'var(--color-accent)',
                }}
              >
                {step.num}
              </span>
              <div>
                <h3 style={{ marginBottom: 'var(--space-2)' }}>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
