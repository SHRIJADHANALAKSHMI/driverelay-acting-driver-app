import { db } from '../db/index.js';
import { drivers, driverVerifications, bookings } from '../db/schema.js';
import { eq, and, or } from 'drizzle-orm';
import crypto from 'crypto';
import type { SubmitVerificationDTO, DriverProfileDTO } from '@driverelay/shared';
import { NotFoundError, ConflictError } from '../common/errors.js';

export class DriverService {
  async submitVerification(userId: string, data: SubmitVerificationDTO): Promise<void> {
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    
    if (driverRecord.length === 0) {
      throw new NotFoundError('Driver profile not found');
    }

    const driver = driverRecord[0];

    if (driver.status !== 'PENDING_VERIFICATION' && driver.status !== 'REJECTED') {
      throw new ConflictError('Driver is already verified or under review');
    }

    await db.transaction(async (tx) => {
      // Create verification record
      await tx.insert(driverVerifications).values({
        id: crypto.randomUUID(),
        driverId: driver.id,
        documentType: 'DRIVERS_LICENSE',
        documentStorageKey: data.documentStorageKey,
        status: 'PENDING',
      });

      // Update driver license and keep status as PENDING_VERIFICATION until admin approves
      await tx.update(drivers)
        .set({ 
          licenseNumber: data.licenseNumber,
          updatedAt: new Date(),
        })
        .where(eq(drivers.id, driver.id));
    });
  }

  async getProfile(userId: string): Promise<DriverProfileDTO> {
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    
    if (driverRecord.length === 0) {
      throw new NotFoundError('Driver profile not found');
    }

    const driver = driverRecord[0];

    return {
      id: driver.id,
      status: driver.status,
      licenseNumber: driver.licenseNumber,
      experienceYears: driver.experienceYears,
      isAvailable: driver.isAvailable,
      rating: driver.rating,
      completedTrips: driver.completedTrips,
      cancellationRate: driver.cancellationRate,
      verifiedAt: driver.verifiedAt ? driver.verifiedAt.toISOString() : null,
    };
  }

  /** Persist the driver online/offline state through the backend. */
  async setAvailability(userId: string, isAvailable: boolean, location?: { lat: number; lng: number }): Promise<DriverProfileDTO> {
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    if (driverRecord.length === 0) throw new NotFoundError('Driver profile not found');
    const driver = driverRecord[0];

    if (driver.status !== 'VERIFIED') {
      throw new ConflictError('Driver must be verified before going online');
    }

    const activeBooking = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.driverId, driver.id),
          or(
            eq(bookings.status, 'DRIVER_ASSIGNED'),
            eq(bookings.status, 'DRIVER_EN_ROUTE'),
            eq(bookings.status, 'DRIVER_ARRIVED'),
            eq(bookings.status, 'TRIP_STARTED'),
            eq(bookings.status, 'TRIP_IN_PROGRESS'),
            eq(bookings.status, 'DESTINATION_REACHED')
          )
        )
      )
      .limit(1);

    if (activeBooking.length > 0) {
      throw new ConflictError('Cannot change availability while on an active trip');
    }

    await db.update(drivers).set({
      isAvailable,
      ...(location ? { currentLat: location.lat, currentLng: location.lng, locationUpdatedAt: new Date() } : {}),
      updatedAt: new Date(),
    }).where(eq(drivers.id, driver.id));

    return this.getProfile(userId);
  }
}
