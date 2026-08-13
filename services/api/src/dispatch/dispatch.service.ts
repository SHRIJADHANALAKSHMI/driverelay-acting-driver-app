import { db } from '../db/index.js';
import { bookings, dispatchRequests, drivers, bookingEvents } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';
import { NotFoundError, ConflictError } from '../common/errors.js';

export class DispatchService {
  async triggerDispatch(bookingId: string): Promise<boolean> {
    // 1. Find an available, verified driver (MVP: first one found)
    const availableDrivers = await db
      .select()
      .from(drivers)
      .where(
        and(
          eq(drivers.status, 'VERIFIED'),
          eq(drivers.isAvailable, true)
        )
      )
      .limit(1);

    if (availableDrivers.length === 0) {
      return false; // No drivers available
    }

    const driver = availableDrivers[0];

    // 2. Create Dispatch Request
    const dispatchId = crypto.randomUUID();
    const timeoutDate = new Date();
    timeoutDate.setMinutes(timeoutDate.getMinutes() + 5); // 5 minute timeout

    await db.transaction(async (tx) => {
      // Create dispatch request
      await tx.insert(dispatchRequests).values({
        id: dispatchId,
        bookingId,
        driverId: driver.id,
        status: 'PENDING',
        score: 1.0, // Mock score for MVP
        timeoutAt: timeoutDate,
      });

      // Update booking status
      await tx.update(bookings)
        .set({ status: 'SEARCHING_DRIVER', updatedAt: new Date() })
        .where(eq(bookings.id, bookingId));

      // Log event
      await tx.insert(bookingEvents).values({
        id: crypto.randomUUID(),
        bookingId,
        fromState: 'REQUESTED',
        toState: 'SEARCHING_DRIVER',
        triggeredBy: 'SYSTEM',
        metadata: { driverId: driver.id },
      });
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

      // Log event
      await tx.insert(bookingEvents).values({
        id: crypto.randomUUID(),
        bookingId: dispatch.bookingId,
        fromState: 'SEARCHING_DRIVER',
        toState: 'DRIVER_ASSIGNED',
        triggeredBy: driverId,
      });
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
