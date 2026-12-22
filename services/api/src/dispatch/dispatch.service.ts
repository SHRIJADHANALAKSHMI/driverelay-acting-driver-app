import { db } from '../db/index.js';
import { bookings, dispatchRequests, drivers, bookingEvents } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';
import { NotFoundError, ConflictError } from '../common/errors.js';
import { notificationService } from '../notifications/notification.service.js';
import { emitTripUpdate } from '../socket.js';

/** Great-circle distance in km (haversine). */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export class DispatchService {
  /** Rank available verified drivers and dispatch to the best candidate(s). */
  async triggerDispatch(bookingId: string): Promise<boolean> {
    // Load booking for pickup coordinates
    const bookingRecords = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (bookingRecords.length === 0) return false;
    const booking = bookingRecords[0];

    // Find available, verified drivers (no active booking)
    const availableDrivers = await db
      .select()
      .from(drivers)
      .where(
        and(
          eq(drivers.status, 'VERIFIED'),
          eq(drivers.isAvailable, true)
        )
      )
      .limit(20);

    if (availableDrivers.length === 0) {
      return false; // No drivers available
    }

    // Rank candidates by a weighted score
    const ranked = availableDrivers
      .map((driver) => {
        let distanceKm = 50;
        if (driver.currentLat !== null && driver.currentLng !== null) {
          distanceKm = haversineKm(driver.currentLat, driver.currentLng, booking.pickupLat, booking.pickupLng);
        }
        const ratingScore = Math.min(1, (driver.rating || 0) / 5);
        const reliabilityScore = Math.max(0, 1 - (driver.cancellationRate || 0) / 100);
        const experienceScore = Math.min(1, driver.completedTrips / 100);
        const distanceScore = Math.max(0, 1 - distanceKm / 100);
        const score =
          ratingScore * 0.3 + reliabilityScore * 0.25 + experienceScore * 0.2 + distanceScore * 0.25;
        return { driver, score, distanceKm };
      })
      .sort((a, b) => b.score - a.score);

    // Dispatch to the top candidates within the configured offer window
    const { settingsService } = await import('../settings/settings.service.js');
    const settings = await settingsService.getSettings();
    const timeoutDate = new Date();
    timeoutDate.setMinutes(timeoutDate.getMinutes() + settings.dispatchWindowMinutes);

    for (const { driver, score, distanceKm } of ranked.slice(0, settings.maxDispatchCandidates)) {
      const dispatchId = crypto.randomUUID();
      await db.transaction(async (tx) => {
        await tx.insert(dispatchRequests).values({
          id: dispatchId,
          bookingId,
          driverId: driver.id,
          status: 'PENDING',
          score: Math.round(score * 100) / 100,
          scoreBreakdown: {
            pickupDistanceKm: Math.round(distanceKm * 10) / 10,
            rating: driver.rating,
            cancellationRate: driver.cancellationRate,
            completedTrips: driver.completedTrips,
            totalScore: Math.round(score * 100) / 100,
          },
          timeoutAt: timeoutDate,
        });

        await tx.update(bookings)
          .set({ status: 'SEARCHING_DRIVER', updatedAt: new Date() })
          .where(eq(bookings.id, bookingId));
      });

      // Notify the driver of the new offer
      await notificationService.create({
        userId: driver.userId,
        title: 'New booking offer',
        body: `${booking.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver'} · ${booking.pickupAddress} → ${booking.destinationAddress}`,
        type: 'DISPATCH_OFFER',
        referenceId: bookingId,
        referenceType: 'BOOKING',
        dispatchId,
      });
    }

    // Log event once
    await db.insert(bookingEvents).values({
      id: crypto.randomUUID(),
      bookingId,
      fromState: 'REQUESTED',
      toState: 'SEARCHING_DRIVER',
      triggeredBy: 'SYSTEM',
      metadata: { candidateCount: ranked.slice(0, settings.maxDispatchCandidates).length },
    });

    return true;
  }

  async acceptDispatch(userId: string, dispatchId: string): Promise<void> {
    // Get driver ID from userId
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    if (driverRecord.length === 0) throw new NotFoundError('Driver not found');
    const driverId = driverRecord[0].id;

    const dispatchRecord = await db.select().from(dispatchRequests).where(eq(dispatchRequests.id, dispatchId)).limit(1);
    if (dispatchRecord.length === 0) throw new NotFoundError('Dispatch request not found');
    
    const dispatch = dispatchRecord[0];
    if (dispatch.driverId !== driverId) throw new ConflictError('Dispatch request does not belong to you');
    if (dispatch.status !== 'PENDING') throw new ConflictError('Dispatch request is no longer pending');

    await db.transaction(async (tx) => {
      // Accept dispatch
      await tx.update(dispatchRequests)
        .set({ status: 'ACCEPTED', respondedAt: new Date() })
        .where(eq(dispatchRequests.id, dispatchId));

      // Update booking
      await tx.update(bookings)
        .set({ status: 'DRIVER_ASSIGNED', driverId, updatedAt: new Date() })
        .where(eq(bookings.id, dispatch.bookingId));

      // Make driver unavailable
      await tx.update(drivers)
        .set({ isAvailable: false })
        .where(eq(drivers.id, driverId));

      // Reject other pending dispatch offers for this booking
      await tx.update(dispatchRequests)
        .set({ status: 'CANCELLED', respondedAt: new Date() })
        .where(and(eq(dispatchRequests.bookingId, dispatch.bookingId), eq(dispatchRequests.status, 'PENDING')));

      // Log event
      await tx.insert(bookingEvents).values({
        id: crypto.randomUUID(),
        bookingId: dispatch.bookingId,
        fromState: 'SEARCHING_DRIVER',
        toState: 'DRIVER_ASSIGNED',
        triggeredBy: driverId,
      });
    });

    // Realtime state broadcast for the accepted trip
    emitTripUpdate(dispatch.bookingId, { status: 'DRIVER_ASSIGNED', driverId });

    // Notify the customer that a driver has been assigned
    await notificationService.create({
      userId: (await db.select().from(bookings).where(eq(bookings.id, dispatch.bookingId)).limit(1))[0].customerId,
      title: 'Driver assigned',
      body: 'A verified driver has accepted your booking and is on the way.',
      type: 'DRIVER_ASSIGNED',
      referenceId: dispatch.bookingId,
      referenceType: 'BOOKING',
    });
  }

  async rejectDispatch(userId: string, dispatchId: string): Promise<void> {
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    if (driverRecord.length === 0) throw new NotFoundError('Driver not found');
    const driverId = driverRecord[0].id;

    const dispatchRecord = await db.select().from(dispatchRequests).where(eq(dispatchRequests.id, dispatchId)).limit(1);
    if (dispatchRecord.length === 0) throw new NotFoundError('Dispatch request not found');
    
    const dispatch = dispatchRecord[0];
    if (dispatch.driverId !== driverId) throw new ConflictError('Dispatch request does not belong to you');
    if (dispatch.status !== 'PENDING') throw new ConflictError('Dispatch request is no longer pending');

    await db.transaction(async (tx) => {
      await tx.update(dispatchRequests)
        .set({ status: 'REJECTED', respondedAt: new Date() })
        .where(eq(dispatchRequests.id, dispatchId));

      // Revert booking status back to REQUESTED so it can be picked up again
      await tx.update(bookings)
        .set({ status: 'REQUESTED', updatedAt: new Date() })
        .where(eq(bookings.id, dispatch.bookingId));
        
      await tx.insert(bookingEvents).values({
        id: crypto.randomUUID(),
        bookingId: dispatch.bookingId,
        fromState: 'SEARCHING_DRIVER',
        toState: 'REQUESTED',
        triggeredBy: driverId,
        metadata: { reason: 'DRIVER_REJECTED' },
      });
    });
    
    // In a real system, we'd recursively call triggerDispatch here to find the next driver
    // For MVP, we'll let it stay REQUESTED (maybe the customer polls or we have a cron).
    // Let's just try to trigger dispatch again immediately.
    this.triggerDispatch(dispatch.bookingId).catch(console.error);
  }
}
