import { Link } from 'react-router-dom';
import { StaticHero, StaticSection, StaticCard } from '../../components/StaticPage';

export function SafetyPage() {
  return (
    <>
      <StaticHero
        eyebrow="Safety"
        title="Every trip is verified, tracked and documented"
        text="DriveRelay protects your vehicle with verified drivers, guided inspections and live tracking on every journey."
      />
      <StaticSection title="How we keep your vehicle safe">
        <StaticCard title="Driver verification">
          <p className="text-sm">
            Every driver passes identity and driving-licence verification before they can accept a single booking. Verified status is enforced server-side, not just shown on a profile.
          </p>
        </StaticCard>
        <StaticCard title="Before/after vehicle inspection">
          <p className="text-sm">
            A guided photo inspection documents your vehicle before handover, at handover, and on completion. The number of photos is tailored to your vehicle type. AI compares the photos and flags possible changes — never making unsafe assertions about who caused them.
          </p>
        </StaticCard>
        <StaticCard title="Live GPS tracking">
          <p className="text-sm">
            Track your vehicle in real time from pickup to destination. Route deviations and unexpected stops are recorded in the trip timeline.
          </p>
        </StaticCard>
        <StaticCard title="Odometer verification">
          <p className="text-sm">
            Odometer readings are captured from photos at trip start and end, cross-checked with GPS distance so every kilometre is accounted for.
          </p>
        </StaticCard>
        <StaticCard title="Trip reports">
          <p className="text-sm">
            Every trip ends with a professional AI-assisted report: route, distance reconciliation, vehicle condition findings and confidence levels.
          </p>
        </StaticCard>
      </StaticSection>
    </>
  );
}

export function VehicleDeliveryPage() {
  return (
    <>
      <StaticHero
        eyebrow="Vehicle Delivery"
        title="Your vehicle, delivered to any city"
        text="A verified driver picks up your car, completes a full inspection, and drives it safely to its destination — with live tracking the whole way."
      />
      <StaticSection title="How vehicle delivery works">
        <StaticCard title="1. Book the delivery">
          <p className="text-sm">Select your vehicle, pickup location and destination. Get a transparent estimate before you commit.</p>
        </StaticCard>
        <StaticCard title="2. AI-guided inspection">
          <p className="text-sm">You capture a set of guided photos of your vehicle — the count is tailored to your vehicle type (e.g. fewer angles for a bike than for a car). Odometer reading recorded with OCR confidence.</p>
        </StaticCard>
        <StaticCard title="3. Driver handover">
          <p className="text-sm">A verified driver arrives, repeats the inspection, and both sides confirm the handover.</p>
        </StaticCard>
        <StaticCard title="4. Live tracking & report">
          <p className="text-sm">Track your vehicle in real time. On arrival, a final inspection is compared with the before photos, and the AI trip report is generated.</p>
        </StaticCard>
      </StaticSection>
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <Link to="/register" className="btn btn-primary btn-lg">Book vehicle delivery</Link>
        </div>
      </div>
    </>
  );
}

export function PersonalDriverPage() {
  return (
    <>
      <StaticHero
        eyebrow="Personal Driver"
        title="A trusted driver for your own car"
        text="Need someone to drive your own vehicle — for a day, a week or a single journey? Verified drivers, your car, your schedule."
      />
      <StaticSection title="When to use a personal driver">
        <StaticCard title="Long drives">
          <p className="text-sm">Family trips, intercity travel or late-night journeys — drive in comfort while a verified professional handles the wheel.</p>
        </StaticCard>
        <StaticCard title="Events & occasions">
          <p className="text-sm">Weddings, functions and business meetings where you want reliable, presentable driving in your own car.</p>
        </StaticCard>
        <StaticCard title="Your terms">
          <p className="text-sm">Choose your vehicle, schedule and route. Every trip ends with the same AI inspection and report protection as delivery.</p>
        </StaticCard>
      </StaticSection>
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <Link to="/register" className="btn btn-primary btn-lg">Book a personal driver</Link>
        </div>
      </div>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <StaticHero
        eyebrow="About DriveRelay"
        title="Hand over the keys. Keep control."
        text="DriveRelay is a verified-driver platform for your own vehicle — with AI-assisted inspection, live tracking and complete trip reports."
      />
      <StaticSection title="Why we built DriveRelay">
        <StaticCard title="Ownership, protected">
          <p className="text-sm">
            Handing your car to someone else should never mean losing visibility. We document every state of your vehicle with photos, odometer readings and GPS.
          </p>
        </StaticCard>
        <StaticCard title="Verification over convenience">
          <p className="text-sm">
            Every driver is identity- and licence-verified before their first trip. Ratings and reliability are measured from real completed trips.
          </p>
        </StaticCard>
        <StaticCard title="AI that reports, not accuses">
          <p className="text-sm">
            Our AI comparison flags possible visual changes with confidence scores and clear disclaimers. It informs — it never makes unsafe legal or insurance assertions.
          </p>
        </StaticCard>
      </StaticSection>
    </>
  );
}

export function BecomeDriverPage() {
  return (
    <>
      <StaticHero
        eyebrow="Drive With Us"
        title="Turn your driving into a business"
        text="Verified drivers earn on vehicle deliveries and personal-driver trips. Flexible hours, transparent earnings, full trip protection."
      />
      <StaticSection title="What you get">
        <StaticCard title="Transparent earnings">
          <p className="text-sm">See the estimated earning before you accept any booking. No hidden deductions.</p>
        </StaticCard>
        <StaticCard title="Guided workflows">
          <p className="text-sm">Inspection, handover and trip screens guide you through every step, so nothing is missed.</p>
        </StaticCard>
        <StaticCard title="Build your profile">
          <p className="text-sm">Ratings, reliability and completed trips build your dispatch ranking — the best drivers get matched first.</p>
        </StaticCard>
        <StaticCard title="Support & dispute resolution">
          <p className="text-sm">Every trip is documented. If anything is disputed, the inspection photos and GPS timeline tell the story.</p>
        </StaticCard>
      </StaticSection>
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <Link to="/register?role=DRIVER" className="btn btn-primary btn-lg">Become a driver</Link>
        </div>
      </div>
    </>
  );
}

export function ContactPage() {
  return (
    <>
      <StaticHero
        eyebrow="Contact"
        title="We're here to help"
        text="Questions about bookings, inspections, reports or becoming a driver — reach out and we'll respond within one business day."
      />
      <StaticSection title="Get in touch">
        <StaticCard title="Support">
          <p className="text-sm">
            Signed in? Open a ticket from your dashboard —{' '}
            <Link to="/dashboard/support" style={{ fontWeight: 'var(--font-medium)' }}>customer support</Link> or{' '}
            <Link to="/driver/support" style={{ fontWeight: 'var(--font-medium)' }}>driver support</Link> — for the fastest response.
          </p>
          <p className="text-sm" style={{ marginTop: 'var(--space-2)' }}>Email: support@driverelay.com</p>
        </StaticCard>
        <StaticCard title="Partnerships">
          <p className="text-sm">For fleet, corporate and driver-partner programmes: partners@driverelay.com</p>
        </StaticCard>
      </StaticSection>
    </>
  );
}

export function FaqPage() {
  return (
    <>
      <StaticHero
        eyebrow="FAQ"
        title="Frequently asked questions"
        text="Quick answers about how DriveRelay works."
      />
      <StaticSection title="Booking & trips">
        <StaticCard title="How does vehicle delivery work?">
          <p className="text-sm">You book a delivery, complete a guided photo inspection (the number of photos is tailored to your vehicle type), hand over the keys to a verified driver, and track your vehicle live. On arrival the final inspection is compared with the before photos and an AI trip report is generated.</p>
        </StaticCard>
        <StaticCard title="Can I schedule a trip in advance?">
          <p className="text-sm">Yes. Choose a date and time during booking, and we'll start matching a driver ahead of the scheduled pickup.</p>
        </StaticCard>
        <StaticCard title="How is the price calculated?">
          <p className="text-sm">Estimates use the straight-line distance between pickup and destination at a transparent per-kilometre rate. The final price is confirmed after the trip based on actual distance.</p>
        </StaticCard>
        <StaticCard title="What if my vehicle gets damaged?">
          <p className="text-sm">The before/after inspection documents the vehicle's condition with AI-assisted comparison. Findings are shared in the trip report so every party has the same evidence.</p>
        </StaticCard>
        <StaticCard title="Who can become a driver?">
          <p className="text-sm">Anyone with a valid driving licence who passes identity verification. Drivers are verified before their first booking and ranked by reliability and ratings.</p>
        </StaticCard>
      </StaticSection>
    </>
  );
}

export function PrivacyPage() {
  return (
    <>
      <StaticHero
        eyebrow="Privacy"
        title="Privacy Policy"
        text="How DriveRelay collects, uses and protects your information."
      />
      <StaticSection title="What we collect">
        <StaticCard title="Account information">
          <p className="text-sm">Name, email, phone and role when you register. Drivers also provide licence details for verification.</p>
        </StaticCard>
        <StaticCard title="Trip information">
          <p className="text-sm">Vehicle details, booking routes, GPS location during active trips, inspection photos and odometer readings — collected to operate and document your trips.</p>
        </StaticCard>
        <StaticCard title="How it's used">
          <p className="text-sm">To provide the service, verify drivers, dispatch bookings, generate reports, and respond to support requests. We do not sell your personal data.</p>
        </StaticCard>
        <StaticCard title="Data retention">
          <p className="text-sm">Trip and inspection records are retained to support dispute resolution and historical reporting. You can request deletion of your account data by contacting support.</p>
        </StaticCard>
      </StaticSection>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <StaticHero
        eyebrow="Legal"
        title="Terms of Service"
        text="The terms that govern your use of DriveRelay."
      />
      <StaticSection title="Your use of DriveRelay">
        <StaticCard title="Service">
          <p className="text-sm">DriveRelay connects vehicle owners with verified drivers for vehicle delivery and personal-driver trips, supported by AI-assisted inspection and tracking.</p>
        </StaticCard>
        <StaticCard title="AI analysis disclaimer">
          <p className="text-sm">AI-assisted visual analysis is informational and is not a legal, insurance, mechanical, or forensic determination. Findings are provided with confidence scores and may require human review.</p>
        </StaticCard>
        <StaticCard title="Cancellations">
          <p className="text-sm">Customers may cancel bookings before a driver starts the trip. Cancellation after handover may be subject to policy review.</p>
        </StaticCard>
        <StaticCard title="Liability">
          <p className="text-sm">DriveRelay facilitates verified driver bookings. Disputes are resolved using the inspection photos, odometer records and GPS timeline captured during each trip.</p>
        </StaticCard>
      </StaticSection>
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="section">
      <div className="container" style={{ textAlign: 'center', padding: 'var(--space-16) 0' }}>
        <h1 style={{ fontSize: 'var(--text-5xl)', marginBottom: 'var(--space-4)' }}>404</h1>
        <h2 style={{ marginBottom: 'var(--space-3)' }}>Page not found</h2>
        <p className="text-sm" style={{ marginBottom: 'var(--space-8)' }}>
          The page you're looking for doesn't exist or has moved.
        </p>
        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center' }}>
          <Link to="/" className="btn btn-primary">Back to home</Link>
          <Link to="/how-it-works" className="btn btn-secondary">How it works</Link>
        </div>
      </div>
    </div>
  );
}
