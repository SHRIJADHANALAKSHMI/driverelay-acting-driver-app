import { db } from '../db/index.js';
import { bookings, dispatchRequests } from '../db/schema.js';
import { eq, or } from 'drizzle-orm';
import crypto from 'crypto';
import type { CreateBookingDTO, BookingDTO, DispatchRequestDTO } from '@driverelay/shared';
import { DispatchService } from '../dispatch/dispatch.service.js';

const dispatchService = new DispatchService();

export class BookingService {
  async createBooking(customerId: string, data: CreateBookingDTO): Promise<BookingDTO> {
    const bookingId = crypto.randomUUID();

    // In a real app we'd calculate distance via Google Maps API. Mocking for MVP.
    const mockDistance = 15.5; 
    const mockPrice = mockDistance * 12; // 12 per km

    await db.insert(bookings).values({
      id: bookingId,
      customerId,
      vehicleId: data.vehicleId,
      tripType: data.tripType,
      status: 'REQUESTED',
      pickupAddress: data.pickupAddress,
      pickupLat: data.pickupLat,
      pickupLng: data.pickupLng,
      destinationAddress: data.destinationAddress,
      destinationLat: data.destinationLat,
      destinationLng: data.destinationLng,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      notes: data.notes,
      plannedDistanceKm: mockDistance,
      estimatedPrice: mockPrice,
    });

    // Fire & Forget dispatch trigger
    setTimeout(() => {
      dispatchService.triggerDispatch(bookingId).catch(console.error);
    }, 100);

    return this.getBookingById(bookingId);
  }

  async getCustomerBookings(customerId: string): Promise<BookingDTO[]> {
    const records = await db.select().from(bookings).where(eq(bookings.customerId, customerId));
    
    return records.map(r => ({
      id: r.id,
      customerId: r.customerId,
      vehicleId: r.vehicleId,
      driverId: r.driverId,
      tripType: r.tripType,
      status: r.status,
      pickupAddress: r.pickupAddress,
      destinationAddress: r.destinationAddress,
      scheduledAt: r.scheduledAt ? r.scheduledAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async getBookingById(bookingId: string): Promise<BookingDTO> {
    const records = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (records.length === 0) throw new Error('Booking not found');
    const r = records[0];

    return {
      id: r.id,
      customerId: r.customerId,
      vehicleId: r.vehicleId,
      driverId: r.driverId,
      tripType: r.tripType,
      status: r.status,
      pickupAddress: r.pickupAddress,
      destinationAddress: r.destinationAddress,
      scheduledAt: r.scheduledAt ? r.scheduledAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    };
  }

  async getDriverPendingDispatches(driverId: string): Promise<DispatchRequestDTO[]> {
    // Join dispatch requests with bookings to get the details
    const records = await db.select({
      dispatch: dispatchRequests,
      booking: bookings,
    })
    .from(dispatchRequests)
    .innerJoin(bookings, eq(dispatchRequests.bookingId, bookings.id))
    .where(
      and(
        eq(dispatchRequests.driverId, driverId),
        eq(dispatchRequests.status, 'PENDING')
      )
    );

    return records.map(r => ({
      id: r.dispatch.id,
      bookingId: r.booking.id,
      status: r.dispatch.status,
      pickupAddress: r.booking.pickupAddress,
      destinationAddress: r.booking.destinationAddress,
      tripType: r.booking.tripType,
      estimatedPrice: r.booking.estimatedPrice || 0,
      requestedAt: r.dispatch.requestedAt.toISOString(),
      timeoutAt: r.dispatch.timeoutAt.toISOString(),
    }));
  }

  async getActiveTrip(driverId: string): Promise<BookingDTO | null> {
    const records = await db.select().from(bookings).where(
      and(
        eq(bookings.driverId, driverId),
        or(
          eq(bookings.status, 'DRIVER_ASSIGNED'),
          eq(bookings.status, 'DRIVER_EN_ROUTE'),
          eq(bookings.status, 'DRIVER_ARRIVED'),
          eq(bookings.status, 'TRIP_STARTED'),
          eq(bookings.status, 'TRIP_IN_PROGRESS')
        )
      )
    ).limit(1);

    if (records.length === 0) return null;
    const r = records[0];
    
    return {
      id: r.id,
      customerId: r.customerId,
      vehicleId: r.vehicleId,
      driverId: r.driverId,
      tripType: r.tripType,
      status: r.status,
      pickupAddress: r.pickupAddress,
      destinationAddress: r.destinationAddress,
      scheduledAt: r.scheduledAt ? r.scheduledAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    };
  }
}

// Needed to implement `and` since I didn't import it in the file above initially
import { and } from 'drizzle-orm';
