import { db } from './index.js';
import {
  users,
  roles,
  userRoles,
  drivers,
  driverVerifications,
  vehicles,
  bookings,
  bookingEvents,
  dispatchRequests,
  trips,
  reports,
  notifications,
  supportTickets,
} from './schema.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { eq, and } from 'drizzle-orm';

/**
 * Demo seed — follows the exact same mechanism as seed_admin.ts (roles lookup,
 * bcrypt hashing, drizzle inserts) and is idempotent: existing users are skipped.
 *
 * Seeded accounts:
 *   customer@driverelay.com / CustomerPassword123!  (CUSTOMER)
 *   driver@driverelay.com   / DriverPassword123!    (DRIVER)
 *
 * Sample data (for realistic dashboards):
 *   · 2 vehicles owned by the customer
 *   · 1 active trip (DRIVER_EN_ROUTE, assigned to the demo driver)
 *   · 1 completed trip (TRIP_COMPLETED + trips + READY report)
 *   · 1 pending dispatch request for the demo driver
 *   · notifications + an open support ticket per role
 */
async function seedDemo() {
  const [customerEmail, driverEmail] = ['customer@driverelay.com', 'driver@driverelay.com'];

  // ── Roles (same pattern as seed_admin.ts) ──
  const getOrCreateRole = async (name: string, description: string) => {
    const existing = await db.select().from(roles).where(eq(roles.name, name)).limit(1);
    if (existing.length > 0) return existing[0].id;
    const id = crypto.randomUUID();
    await db.insert(roles).values({ id, name, description });
    return id;
  };
  const customerRoleId = await getOrCreateRole('CUSTOMER', 'Vehicle Owner / Customer');
  const driverRoleId = await getOrCreateRole('DRIVER', 'Verified Driver');

  // ── Users ──
  const createUser = async (email: string, password: string, firstName: string, lastName: string, phone: string, roleId: string) => {
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      console.log(`User ${email} already exists — skipping.`);
      return existing[0];
    }
    const userId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 12);
    await db.transaction(async (tx) => {
      await tx.insert(users).values({
        id: userId,
        email,
        phone,
        firstName,
        lastName,
        passwordHash,
        emailVerified: true,
        phoneVerified: true,
      });
      await tx.insert(userRoles).values({ id: crypto.randomUUID(), userId, roleId });
    });
    console.log(`Created ${roleId} user: ${email}`);
    return { id: userId };
  };

  const customer = await createUser(customerEmail, 'CustomerPassword123!', 'Priya', 'Sharma', '+919876543210', customerRoleId);
  const driverUser = await createUser(driverEmail, 'DriverPassword123!', 'Arun', 'Kumar', '+919876543211', driverRoleId);

  // ── Driver profile (verified + available) ──
  const existingDriver = await db.select().from(drivers).where(eq(drivers.userId, driverUser.id)).limit(1);
  let driverId: string;
  if (existingDriver.length > 0) {
    driverId = existingDriver[0].id;
    console.log('Driver profile already exists — skipping.');
  } else {
    driverId = crypto.randomUUID();
    await db.insert(drivers).values({
      id: driverId,
      userId: driverUser.id,
      status: 'VERIFIED',
      licenseNumber: 'TN01 2018 004521',
      experienceYears: 6,
      serviceArea: ['Coimbatore', 'Chennai', 'Bengaluru'],
      isAvailable: true,
      rating: 4.8,
      completedTrips: 42,
      cancellationRate: 3.5,
      currentLat: 11.0168,
      currentLng: 76.9558,
      locationUpdatedAt: new Date(),
      verifiedAt: new Date(Date.now() - 30 * 24 * 3600_000),
    });
    console.log('Created VERIFIED driver profile.');

    // Verification documents
    const docs = [
      { documentType: 'DRIVING_LICENSE', status: 'APPROVED' as const },
      { documentType: 'ID_PROOF', status: 'APPROVED' as const },
      { documentType: 'BACKGROUND_CHECK', status: 'PENDING' as const },
    ];
    for (const doc of docs) {
      await db.insert(driverVerifications).values({
        id: crypto.randomUUID(),
        driverId,
        documentType: doc.documentType,
        documentStorageKey: `demo/${doc.documentType.toLowerCase()}.jpg`,
        status: doc.status,
        reviewedBy: doc.status === 'APPROVED' ? (await db.select({ id: roles.id }).from(roles).where(eq(roles.name, 'ADMIN')).limit(1))[0]?.id : null,
        reviewedAt: doc.status === 'APPROVED' ? new Date(Date.now() - 25 * 24 * 3600_000) : null,
      });
    }
  }

  // ── Customer vehicles ──
  const existingVehicles = await db.select().from(vehicles).where(eq(vehicles.ownerId, customer.id)).limit(1);
  let cretaId: string;
  if (existingVehicles.length > 0) {
    cretaId = existingVehicles[0].id;
    console.log('Vehicles already exist — skipping.');
  } else {
    const v1 = crypto.randomUUID();
    const v2 = crypto.randomUUID();
    await db.insert(vehicles).values([
      {
        id: v1,
        ownerId: customer.id,
        vehicleType: 'CAR',
        make: 'Hyundai',
        model: 'Creta SX(O)',
        year: 2022,
        color: 'Pearl White',
        registrationNumber: 'TN 38 AB 4821',
        registrationState: 'Tamil Nadu',
        fuelType: 'PETROL',
        transmission: 'AUTOMATIC',
      },
      {
        id: v2,
        ownerId: customer.id,
        vehicleType: 'BIKE',
        make: 'Yamaha',
        model: 'FZ-S V3',
        year: 2021,
        color: 'Matte Black',
        registrationNumber: 'TN 38 CD 9021',
        registrationState: 'Tamil Nadu',
        fuelType: 'PETROL',
        transmission: 'MANUAL',
      },
    ]);
    cretaId = v1;
    console.log('Created 2 vehicles.');
  }

  // ── Bookings ──
  // Active trip (oldest active → customer active-trip query returns this one)
  const activeBookingId = crypto.randomUUID();
  // Pending dispatch (newest active → stays behind the active trip for the customer query)
  const dispatchBookingId = crypto.randomUUID();
  // Completed trip
  const completedBookingId = crypto.randomUUID();

  const existingBookings = await db.select().from(bookings).where(eq(bookings.customerId, customer.id)).limit(1);
  if (existingBookings.length > 0) {
    console.log('Bookings already exist — skipping.');
  } else {
    const now = Date.now();
    await db.insert(bookings).values([
      // 1. Active trip: Coimbatore → Chennai, driver en route
      {
        id: activeBookingId,
        customerId: customer.id,
        vehicleId: cretaId,
        driverId,
        tripType: 'VEHICLE_DELIVERY',
        status: 'DRIVER_EN_ROUTE',
        pickupAddress: 'Gandhipuram, Coimbatore, Tamil Nadu',
        pickupLat: 11.0176,
        pickupLng: 76.9677,
        destinationAddress: 'T Nagar, Chennai, Tamil Nadu',
        destinationLat: 13.0418,
        destinationLng: 80.2342,
        plannedDistanceKm: 507.5,
        plannedDurationMinutes: 677,
        estimatedPrice: 6090,
        createdAt: new Date(now - 2 * 24 * 3600_000),
        updatedAt: new Date(now - 3600_000),
      },
      // 2. Pending dispatch: short airport run, still searching for a driver
      {
        id: dispatchBookingId,
        customerId: customer.id,
        vehicleId: cretaId,
        tripType: 'PERSONAL_DRIVER',
        status: 'SEARCHING_DRIVER',
        pickupAddress: 'RS Puram, Coimbatore, Tamil Nadu',
        pickupLat: 11.0124,
        pickupLng: 76.9486,
        destinationAddress: 'Coimbatore International Airport, Tamil Nadu',
        destinationLat: 11.0287,
        destinationLng: 77.0407,
        plannedDistanceKm: 9.6,
        plannedDurationMinutes: 25,
        estimatedPrice: 150,
        createdAt: new Date(now - 3600_000),
        updatedAt: new Date(now - 3600_000),
      },
      // 3. Completed trip: Coimbatore → Bengaluru with trip + report
      {
        id: completedBookingId,
        customerId: customer.id,
        vehicleId: cretaId,
        driverId,
        tripType: 'VEHICLE_DELIVERY',
        status: 'TRIP_COMPLETED',
        pickupAddress: 'Peelamedu, Coimbatore, Tamil Nadu',
        pickupLat: 11.0301,
        pickupLng: 77.0334,
        destinationAddress: 'Koramangala, Bengaluru, Karnataka',
        destinationLat: 12.9352,
        destinationLng: 77.6245,
        plannedDistanceKm: 385.2,
        plannedDurationMinutes: 514,
        estimatedPrice: 4622,
        finalPrice: 4650,
        createdAt: new Date(now - 9 * 24 * 3600_000),
        updatedAt: new Date(now - 8 * 24 * 3600_000),
      },
    ]);
    console.log('Created 3 bookings (active, pending dispatch, completed).');

    // Booking event history
    const chain = [
      { id: activeBookingId, events: ['DRAFT→REQUESTED', 'REQUESTED→SEARCHING_DRIVER', 'SEARCHING_DRIVER→DRIVER_ASSIGNED', 'DRIVER_ASSIGNED→DRIVER_EN_ROUTE'] },
      { id: dispatchBookingId, events: ['DRAFT→REQUESTED', 'REQUESTED→SEARCHING_DRIVER'] },
      { id: completedBookingId, events: ['DRAFT→REQUESTED', 'REQUESTED→SEARCHING_DRIVER', 'SEARCHING_DRIVER→DRIVER_ASSIGNED', 'DRIVER_ASSIGNED→DRIVER_EN_ROUTE', 'DRIVER_EN_ROUTE→DRIVER_ARRIVED', 'DRIVER_ARRIVED→INSPECTION_PENDING', 'INSPECTION_PENDING→INSPECTION_COMPLETED', 'INSPECTION_COMPLETED→HANDOVER_PENDING', 'HANDOVER_PENDING→VEHICLE_HANDED_OVER', 'VEHICLE_HANDED_OVER→TRIP_STARTED', 'TRIP_STARTED→TRIP_IN_PROGRESS', 'TRIP_IN_PROGRESS→DESTINATION_REACHED', 'DESTINATION_REACHED→FINAL_INSPECTION_PENDING', 'FINAL_INSPECTION_PENDING→FINAL_INSPECTION_COMPLETED', 'FINAL_INSPECTION_COMPLETED→TRIP_COMPLETED'] },
    ];
    for (const { id, events } of chain) {
      let from = 'DRAFT';
      for (const evt of events) {
        const [, to] = evt.split('→');
        await db.insert(bookingEvents).values({
          id: crypto.randomUUID(),
          bookingId: id,
          fromState: from,
          toState: to,
          triggeredBy: to === 'DRIVER_EN_ROUTE' || to === 'DRIVER_ARRIVED' || to === 'TRIP_STARTED' || to === 'TRIP_IN_PROGRESS' || to === 'DESTINATION_REACHED' ? driverId : customer.id,
        });
        from = to;
      }
    }

    // Trip + report for the completed booking
    const tripId = crypto.randomUUID();
    await db.insert(trips).values({
      id: tripId,
      bookingId: completedBookingId,
      driverId,
      vehicleId: cretaId,
      startedAt: new Date(now - 8 * 24 * 3600_000),
      completedAt: new Date(now - 8 * 24 * 3600_000 + 7 * 3600_000),
      actualDistanceKm: 388.4,
      actualDurationMinutes: 421,
      startOdometerKm: 24482,
      endOdometerKm: 24870,
      odometerDistanceKm: 388,
      gpsDistanceKm: 390.1,
    });
    await db.insert(reports).values({
      id: crypto.randomUUID(),
      bookingId: completedBookingId,
      tripId,
      status: 'READY',
      reportData: {
        summary: 'Trip completed without any significant vehicle condition changes.',
        notes: ['Odometer verified within tolerance (388 km odometer vs 390 km GPS).'],
      },
      generatedAt: new Date(now - 8 * 24 * 3600_000 + 8 * 3600_000),
    });

    // Pending dispatch request for the demo driver
    await db.insert(dispatchRequests).values({
      id: crypto.randomUUID(),
      bookingId: dispatchBookingId,
      driverId,
      status: 'PENDING',
      score: 87.5,
      scoreBreakdown: { distance: 32, rating: 26, availability: 20, experience: 9.5 },
      requestedAt: new Date(now - 1800_000),
      timeoutAt: new Date(now + 4 * 60_000),
    });
    console.log('Created trip, READY report, and pending dispatch request.');
  }

  // ── Notifications (unread, so badges show) ──
  const countCustomerNotifs = await db.select().from(notifications).where(and(eq(notifications.userId, customer.id), eq(notifications.isRead, false))).limit(1);
  if (countCustomerNotifs.length === 0) {
    await db.insert(notifications).values([
      { id: crypto.randomUUID(), userId: customer.id, title: 'Trip update', body: 'Your vehicle delivery booking is now: driver en route.', type: 'BOOKING_UPDATE', referenceId: activeBookingId, referenceType: 'BOOKING' },
      { id: crypto.randomUUID(), userId: customer.id, title: 'Report ready', body: 'Your AI trip report for the Bengaluru trip is ready to view.', type: 'REPORT_READY', referenceId: completedBookingId, referenceType: 'BOOKING' },
    ]);
  }

  const countDriverNotifs = await db.select().from(notifications).where(and(eq(notifications.userId, driverUser.id), eq(notifications.isRead, false))).limit(1);
  if (countDriverNotifs.length === 0) {
    await db.insert(notifications).values([
      { id: crypto.randomUUID(), userId: driverUser.id, title: 'New trip request', body: 'A new personal driver request is available near RS Puram.', type: 'DISPATCH_REQUEST', referenceId: dispatchBookingId, referenceType: 'BOOKING' },
      { id: crypto.randomUUID(), userId: driverUser.id, title: 'Trip update', body: 'Your assigned vehicle delivery trip is now: driver en route.', type: 'BOOKING_UPDATE', referenceId: activeBookingId, referenceType: 'BOOKING' },
    ]);
  }

  // ── Support tickets ──
  const countCustomerTickets = await db.select().from(supportTickets).where(eq(supportTickets.userId, customer.id)).limit(1);
  if (countCustomerTickets.length === 0) {
    await db.insert(supportTickets).values({
      id: crypto.randomUUID(),
      userId: customer.id,
      bookingId: completedBookingId,
      subject: 'Question about my trip report',
      description: 'Can I download a PDF copy of the final trip report?',
      status: 'OPEN',
      priority: 'LOW',
    });
  }
  const countDriverTickets = await db.select().from(supportTickets).where(eq(supportTickets.userId, driverUser.id)).limit(1);
  if (countDriverTickets.length === 0) {
    await db.insert(supportTickets).values({
      id: crypto.randomUUID(),
      userId: driverUser.id,
      subject: 'Payout question',
      description: 'When will earnings from last week be transferred?',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
    });
  }

  console.log('──────────────────────────────');
  console.log('Demo seed complete!');
  console.log('Customer: customer@driverelay.com / CustomerPassword123!');
  console.log('Driver:   driver@driverelay.com / DriverPassword123!');
  process.exit(0);
}

seedDemo().catch((err) => {
  console.error(err);
  process.exit(1);
});
