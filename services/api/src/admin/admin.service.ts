import { db } from '../db/index.js';
import {
  users,
  userRoles,
  roles,
  drivers,
  driverVerifications,
  vehicles,
  bookings,
  trips,
  reports,
  inspections,
  aiAnalysisResults,
  supportTickets,
  notifications,
  bookingEvents,
} from '../db/schema.js';
import { eq, and, desc, sql } from 'drizzle-orm';
import { NotFoundError } from '../common/errors.js';

const ACTIVE_TRIP_STATUSES = [
  'DRIVER_ASSIGNED',
  'DRIVER_EN_ROUTE',
  'DRIVER_ARRIVED',
  'INSPECTION_PENDING',
  'INSPECTION_COMPLETED',
  'HANDOVER_PENDING',
  'VEHICLE_HANDED_OVER',
  'TRIP_STARTED',
  'TRIP_IN_PROGRESS',
  'TRIP_PAUSED',
  'DESTINATION_REACHED',
  'FINAL_INSPECTION_PENDING',
  'FINAL_INSPECTION_COMPLETED',
];

export class AdminService {
  async overview() {
    const [userCount, driverCount, vehicleCount, activeTripCount, pendingVerificationCount, pendingReviewCount, openTicketCount, reportCount] =
      await Promise.all([
        db.select().from(users),
        db.select().from(drivers),
        db.select().from(vehicles),
        db.select().from(bookings),
        db.select().from(driverVerifications),
        db.select().from(aiAnalysisResults),
        db.select().from(supportTickets),
        db.select().from(reports),
      ]);

    const verifiedDrivers = driverCount.filter((d) => d.status === 'VERIFIED').length;
    const activeTrips = activeTripCount.filter((b) => ACTIVE_TRIP_STATUSES.includes(b.status)).length;
    const pendingVerifications = pendingVerificationCount.filter((v) => v.status === 'PENDING').length;
    const pendingReviews = pendingReviewCount.filter((f) => f.requiresReview).length;
    const openTickets = openTicketCount.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length;

    return {
      totalUsers: userCount.length,
      totalDrivers: driverCount.length,
      verifiedDrivers,
      totalVehicles: vehicleCount.length,
      activeTrips,
      totalBookings: activeTripCount.length,
      completedTrips: activeTripCount.filter((b) => b.status === 'TRIP_COMPLETED').length,
      pendingVerifications,
      pendingReviews,
      openTickets,
      totalReports: reportCount.length,
      readyReports: reportCount.filter((r) => r.status === 'READY').length,
    };
  }

  async liveTrips() {
    const records = await db.select().from(bookings);
    const active = records
      .filter((b) => ACTIVE_TRIP_STATUSES.includes(b.status))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return Promise.all(
      active.map(async (b) => {
        const tripRecords = await db.select().from(trips).where(eq(trips.bookingId, b.id)).limit(1);
        const driverRecords = b.driverId ? await db.select().from(drivers).where(eq(drivers.id, b.driverId)).limit(1) : [];
        let driverName = null;
        if (driverRecords.length > 0) {
          const u = await db.select().from(users).where(eq(users.id, driverRecords[0].userId)).limit(1);
          driverName = u.length > 0 ? `${u[0].firstName} ${u[0].lastName}` : null;
        }
        return {
          id: b.id,
          status: b.status,
          tripType: b.tripType,
          pickupAddress: b.pickupAddress,
          pickupLat: b.pickupLat,
          pickupLng: b.pickupLng,
          destinationAddress: b.destinationAddress,
          destinationLat: b.destinationLat,
          destinationLng: b.destinationLng,
          driverId: b.driverId ?? null,
          driverName,
          vehicleId: b.vehicleId,
          scheduledAt: b.scheduledAt ? b.scheduledAt.toISOString() : null,
          startedAt: tripRecords[0]?.startedAt ? tripRecords[0].startedAt.toISOString() : null,
          driverLat: driverRecords[0]?.currentLat ?? null,
          driverLng: driverRecords[0]?.currentLng ?? null,
          updatedAt: b.updatedAt.toISOString(),
        };
      })
    );
  }

  async listDrivers() {
    const driverRecords = await db.select().from(drivers).orderBy(desc(drivers.createdAt));
    return Promise.all(
      driverRecords.map(async (d) => {
        const u = await db.select().from(users).where(eq(users.id, d.userId)).limit(1);
        const verifications = await db.select().from(driverVerifications).where(eq(driverVerifications.driverId, d.id));
        return {
          id: d.id,
          userId: d.userId,
          name: u.length > 0 ? `${u[0].firstName} ${u[0].lastName}` : 'Unknown',
          email: u.length > 0 ? u[0].email : null,
          phone: u.length > 0 ? u[0].phone : null,
          status: d.status,
          licenseNumber: d.licenseNumber,
          experienceYears: d.experienceYears,
          isAvailable: d.isAvailable,
          rating: d.rating,
          completedTrips: d.completedTrips,
          cancellationRate: d.cancellationRate,
          verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
          createdAt: d.createdAt.toISOString(),
          verifications: verifications.map((v) => ({
            id: v.id,
            documentType: v.documentType,
            status: v.status,
            rejectionReason: v.rejectionReason,
            createdAt: v.createdAt.toISOString(),
          })),
        };
      })
    );
  }

  async verifyDriver(driverId: string, approve: boolean, rejectionReason?: string) {
    const records = await db.select().from(drivers).where(eq(drivers.id, driverId)).limit(1);
    if (records.length === 0) throw new NotFoundError('Driver not found');
    const driver = records[0];

    const newStatus = approve ? 'VERIFIED' : 'REJECTED';

    await db.transaction(async (tx) => {
      await tx.update(drivers)
        .set({
          status: newStatus,
          ...(approve ? { verifiedAt: new Date() } : {}),
          updatedAt: new Date(),
        })
        .where(eq(drivers.id, driverId));

      await tx.update(driverVerifications)
        .set({
          status: approve ? 'APPROVED' : 'REJECTED',
          reviewedAt: new Date(),
          ...(rejectionReason ? { rejectionReason } : {}),
        })
        .where(eq(driverVerifications.driverId, driverId));
    });

    // Notify the driver
    const { notificationService } = await import('../notifications/notification.service.js');
    await notificationService.create({
      userId: driver.userId,
      title: approve ? 'Profile verified' : 'Verification rejected',
      body: approve
        ? 'Congratulations! Your driver profile is verified. You can now go online and accept bookings.'
        : rejectionReason
          ? `Your verification was rejected: ${rejectionReason}`
          : 'Your verification was rejected. Please contact support.',
      type: 'DRIVER_VERIFICATION',
    });

    return this.listDrivers();
  }

  async dispatchQueue() {
    const { dispatchRequests } = await import('../db/schema.js');
    const records = await db
      .select({
        dispatch: dispatchRequests,
        booking: bookings,
      })
      .from(dispatchRequests)
      .innerJoin(bookings, eq(dispatchRequests.bookingId, bookings.id))
      .where(eq(dispatchRequests.status, 'PENDING'))
      .orderBy(desc(dispatchRequests.score));

    return Promise.all(
      records.map(async (r) => {
        const driverRecords = await db.select().from(drivers).where(eq(drivers.id, r.dispatch.driverId)).limit(1);
        const driver = driverRecords[0] ?? null;
        let driverName = null;
        if (driver) {
          const u = await db.select().from(users).where(eq(users.id, driver.userId)).limit(1);
          driverName = u.length > 0 ? `${u[0].firstName} ${u[0].lastName}` : null;
        }
        return {
          dispatchId: r.dispatch.id,
          bookingId: r.booking.id,
          status: r.dispatch.status,
          score: r.dispatch.score,
          scoreBreakdown: r.dispatch.scoreBreakdown,
          requestedAt: r.dispatch.requestedAt.toISOString(),
          timeoutAt: r.dispatch.timeoutAt.toISOString(),
          tripType: r.booking.tripType,
          pickupAddress: r.booking.pickupAddress,
          destinationAddress: r.booking.destinationAddress,
          estimatedPrice: r.booking.estimatedPrice,
          driverId: r.dispatch.driverId,
          driverName,
          driverRating: driver?.rating ?? null,
          driverReliability: driver ? Math.round((1 - driver.cancellationRate / 100) * 100) : null,
        };
      })
    );
  }

  async listUsers() {
    const userRecords = await db.select().from(users).orderBy(desc(users.createdAt));
    return Promise.all(
      userRecords.map(async (u) => {
        const roleRecords = await db
          .select({ name: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, u.id));
        return {
          id: u.id,
          name: `${u.firstName} ${u.lastName}`,
          email: u.email,
          phone: u.phone,
          roles: roleRecords.map((r) => r.name),
          isActive: u.isActive,
          emailVerified: u.emailVerified,
          createdAt: u.createdAt.toISOString(),
          lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        };
      })
    );
  }

  async listVehicles() {
    const vehicleRecords = await db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
    return Promise.all(
      vehicleRecords.map(async (v) => {
        const ownerRecords = await db.select().from(users).where(eq(users.id, v.ownerId)).limit(1);
        return {
          id: v.id,
          make: v.make,
          model: v.model,
          year: v.year,
          color: v.color,
          registrationNumber: v.registrationNumber,
          registrationState: v.registrationState,
          fuelType: v.fuelType,
          transmission: v.transmission,
          isActive: v.isActive,
          ownerName: ownerRecords.length > 0 ? `${ownerRecords[0].firstName} ${ownerRecords[0].lastName}` : null,
          ownerEmail: ownerRecords.length > 0 ? ownerRecords[0].email : null,
          createdAt: v.createdAt.toISOString(),
        };
      })
    );
  }

  async listInspections() {
    const records = await db.select().from(inspections).orderBy(desc(inspections.createdAt));
    return Promise.all(
      records.map(async (i) => {
        const bookingRecords = await db.select().from(bookings).where(eq(bookings.id, i.bookingId)).limit(1);
        const vehicleRecords = await db.select().from(vehicles).where(eq(vehicles.id, i.vehicleId)).limit(1);
        return {
          id: i.id,
          bookingId: i.bookingId,
          stage: i.stage,
          isComplete: i.isComplete,
          completedCategories: i.completedCategories,
          totalCategories: i.totalCategories,
          vehicleLabel: vehicleRecords.length > 0 ? `${vehicleRecords[0].make} ${vehicleRecords[0].model}` : null,
          pickupAddress: bookingRecords[0]?.pickupAddress ?? null,
          destinationAddress: bookingRecords[0]?.destinationAddress ?? null,
          createdAt: i.createdAt.toISOString(),
          completedAt: i.completedAt ? i.completedAt.toISOString() : null,
        };
      })
    );
  }

  async listAiFindings() {
    const records = await db.select().from(aiAnalysisResults).orderBy(desc(aiAnalysisResults.createdAt));
    return records.map((f) => ({
      id: f.id,
      bookingId: f.bookingId,
      category: f.category,
      resultType: f.resultType,
      description: f.description,
      confidence: f.confidence,
      requiresReview: f.requiresReview,
      model: f.model,
      modelVersion: f.modelVersion,
      createdAt: f.createdAt.toISOString(),
    }));
  }

  async listDisputes() {
    const records = await db
      .select()
      .from(bookings)
      .where(eq(bookings.status, 'DISPUTED'))
      .orderBy(desc(bookings.updatedAt));

    return Promise.all(
      records.map(async (b) => {
        const support = await db.select().from(supportTickets).where(eq(supportTickets.bookingId, b.id));
        return {
          bookingId: b.id,
          tripType: b.tripType,
          status: b.status,
          pickupAddress: b.pickupAddress,
          destinationAddress: b.destinationAddress,
          cancellationReason: b.cancellationReason,
          updatedAt: b.updatedAt.toISOString(),
          tickets: support.map((t) => ({
            id: t.id,
            subject: t.subject,
            status: t.status,
            priority: t.priority,
            createdAt: t.createdAt.toISOString(),
          })),
        };
      })
    );
  }

  async analytics() {
    const [bookingRecords, userRecords, driverRecords, inspectionRecords, findingRecords] = await Promise.all([
      db.select().from(bookings),
      db.select().from(users),
      db.select().from(drivers),
      db.select().from(inspections),
      db.select().from(aiAnalysisResults),
    ]);

    const byMonth = new Map<string, { bookings: number; completed: number; revenue: number }>();
    for (const b of bookingRecords) {
      const key = b.createdAt.toISOString().slice(0, 7);
      const entry = byMonth.get(key) ?? { bookings: 0, completed: 0, revenue: 0 };
      entry.bookings += 1;
      if (b.status === 'TRIP_COMPLETED') entry.completed += 1;
      entry.revenue += b.finalPrice ?? b.estimatedPrice ?? 0;
      byMonth.set(key, entry);
    }

    const tripTypeCounts: Record<string, number> = {};
    for (const b of bookingRecords) tripTypeCounts[b.tripType] = (tripTypeCounts[b.tripType] ?? 0) + 1;

    const findingTypes: Record<string, number> = {};
    for (const f of findingRecords) findingTypes[f.resultType] = (findingTypes[f.resultType] ?? 0) + 1;

    return {
      totalBookings: bookingRecords.length,
      completedBookings: bookingRecords.filter((b) => b.status === 'TRIP_COMPLETED').length,
      cancelledBookings: bookingRecords.filter((b) => b.status === 'CANCELLED').length,
      totalRevenue: bookingRecords.reduce((sum, b) => sum + (b.finalPrice ?? b.estimatedPrice ?? 0), 0),
      avgRating: driverRecords.length
        ? Math.round((driverRecords.reduce((s, d) => s + d.rating, 0) / driverRecords.length) * 10) / 10
        : 0,
      verifiedDriverCount: driverRecords.filter((d) => d.status === 'VERIFIED').length,
      inspectionsCompleted: inspectionRecords.filter((i) => i.isComplete).length,
      monthly: Array.from(byMonth.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, v]) => ({ month, ...v })),
      tripTypeCounts,
      findingTypes,
    };
  }

  async resolveDispute(bookingId: string, resolution: string) {
    const records = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (records.length === 0) throw new NotFoundError('Booking not found');

    await db.update(bookings).set({
      status: 'TRIP_COMPLETED',
      notes: records[0].notes
        ? `${records[0].notes}\n[Dispute resolved: ${resolution}]`
        : `[Dispute resolved: ${resolution}]`,
      updatedAt: new Date(),
    }).where(eq(bookings.id, bookingId));

    return { bookingId, resolution };
  }
}
