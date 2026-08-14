import { db } from '../db/index.js';
import { trips, tripLocations, tripEvents, bookings, reports, routeSnapshots, drivers } from '../db/schema.js';
import { eq, desc, and } from 'drizzle-orm';
import crypto from 'crypto';
import { NotFoundError, ConflictError } from '../common/errors.js';
import { notificationService } from '../notifications/notification.service.js';

export class TripService {
  /** Create the trip record when a booking starts. */
  async createTrip(bookingId: string): Promise<string> {
    const bookingRecords = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (bookingRecords.length === 0) throw new NotFoundError('Booking not found');
    const booking = bookingRecords[0];
    if (!booking.driverId) throw new ConflictError('No driver assigned');

    const existing = await db.select().from(trips).where(eq(trips.bookingId, bookingId)).limit(1);
    if (existing.length > 0) return existing[0].id;

    const tripId = crypto.randomUUID();
    await db.insert(trips).values({
      id: tripId,
      bookingId,
      driverId: booking.driverId,
      vehicleId: booking.vehicleId,
      startedAt: new Date(),
    });

    await db.insert(tripEvents).values({
      id: crypto.randomUUID(),
      tripId,
      eventType: 'TRIP_STARTED',
      description: 'Trip started',
      lat: booking.pickupLat,
      lng: booking.pickupLng,
    });

    return tripId;
  }

  async getTrip(tripId: string) {
    const records = await db.select().from(trips).where(eq(trips.id, tripId)).limit(1);
    if (records.length === 0) throw new NotFoundError('Trip not found');
    const trip = records[0];

    const [locationRecords, eventRecords] = await Promise.all([
      db.select().from(tripLocations).where(eq(tripLocations.tripId, tripId)).orderBy(desc(tripLocations.timestamp)).limit(200),
      db.select().from(tripEvents).where(eq(tripEvents.tripId, tripId)).orderBy(desc(tripEvents.createdAt)).limit(100),
    ]);

    return {
      ...trip,
      startedAt: trip.startedAt ? trip.startedAt.toISOString() : null,
      completedAt: trip.completedAt ? trip.completedAt.toISOString() : null,
      createdAt: trip.createdAt.toISOString(),
      updatedAt: trip.updatedAt.toISOString(),
      locations: locationRecords.map((l) => ({
        lat: l.lat,
        lng: l.lng,
        accuracy: l.accuracy,
        speed: l.speed,
        heading: l.heading,
        timestamp: l.timestamp.toISOString(),
      })),
      events: eventRecords.map((e) => ({
        eventType: e.eventType,
        description: e.description,
        lat: e.lat,
        lng: e.lng,
        metadata: e.metadata,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  async addLocation(tripId: string, data: { lat: number; lng: number; accuracy: number; speed?: number; heading?: number; altitude?: number }) {
    await db.insert(tripLocations).values({
      id: crypto.randomUUID(),
      tripId,
      lat: data.lat,
      lng: data.lng,
      accuracy: data.accuracy,
      speed: data.speed ?? null,
      heading: data.heading ?? null,
      altitude: data.altitude ?? null,
      timestamp: new Date(),
    });
  }

  async getLocations(tripId: string) {
    const records = await db.select().from(tripLocations).where(eq(tripLocations.tripId, tripId)).orderBy(tripLocations.timestamp);
    return records.map((l) => ({
      lat: l.lat,
      lng: l.lng,
      accuracy: l.accuracy,
      speed: l.speed,
      heading: l.heading,
      timestamp: l.timestamp.toISOString(),
    }));
  }

  async completeTrip(tripId: string, gpsDistanceKm?: number, actualDurationMinutes?: number) {
    const records = await db.select().from(trips).where(eq(trips.id, tripId)).limit(1);
    if (records.length === 0) throw new NotFoundError('Trip not found');

    await db
      .update(trips)
      .set({
        completedAt: new Date(),
        ...(gpsDistanceKm !== undefined ? { gpsDistanceKm } : {}),
        ...(actualDurationMinutes !== undefined ? { actualDurationMinutes } : {}),
        updatedAt: new Date(),
      })
      .where(eq(trips.id, tripId));

    await db.insert(tripEvents).values({
      id: crypto.randomUUID(),
      tripId,
      eventType: 'TRIP_COMPLETED',
      description: 'Trip completed',
    });

    // Update driver stats and restore availability after a completed trip
    const trip = records[0];
    const bookingRecords = await db.select().from(bookings).where(eq(bookings.id, trip.bookingId)).limit(1);
    if (bookingRecords.length > 0 && bookingRecords[0].driverId) {
      const driverId = bookingRecords[0].driverId;
      const driverRecords = await db.select().from(drivers).where(eq(drivers.id, driverId)).limit(1);
      if (driverRecords.length > 0) {
        const d = driverRecords[0];
        await db
          .update(drivers)
          .set({
            completedTrips: (d.completedTrips ?? 0) + 1,
            isAvailable: true,
            updatedAt: new Date(),
          })
          .where(eq(drivers.id, driverId));
      }
    }
  }

  /** Get or generate the trip report. */
  async getReport(tripId: string) {
    const tripRecords = await db.select().from(trips).where(eq(trips.id, tripId)).limit(1);
    if (tripRecords.length === 0) throw new NotFoundError('Trip not found');
    const trip = tripRecords[0];

    const reportRecords = await db.select().from(reports).where(eq(reports.bookingId, trip.bookingId)).limit(1);
    if (reportRecords.length > 0) return reportRecords[0];

    // Create a queued report — generation is triggered by the inspection/completion pipeline
    const reportId = crypto.randomUUID();
    await db.insert(reports).values({
      id: reportId,
      bookingId: trip.bookingId,
      tripId,
      status: 'QUEUED',
    });
    return (await db.select().from(reports).where(eq(reports.id, reportId)).limit(1))[0];
  }

  async addEvent(tripId: string, eventType: string, description: string, lat?: number, lng?: number, metadata?: Record<string, unknown>) {
    await db.insert(tripEvents).values({
      id: crypto.randomUUID(),
      tripId,
      eventType,
      description,
      lat: lat ?? null,
      lng: lng ?? null,
      metadata: metadata ?? null,
    });
  }
}

export const tripService = new TripService();
