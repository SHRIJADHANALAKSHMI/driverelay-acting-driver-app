import { db } from '../db/index.js';
import { bookings, dispatchRequests, bookingEvents, drivers, trips } from '../db/schema.js';
import { eq, or, and } from 'drizzle-orm';
import crypto from 'crypto';
import type { CreateBookingDTO, BookingDTO, DispatchRequestDTO, BookingState } from '@driverelay/shared';
import { BOOKING_TRANSITIONS } from '@driverelay/shared';
import { DispatchService } from '../dispatch/dispatch.service.js';
import { NotFoundError, ConflictError, BadRequestError } from '../common/errors.js';
import { notificationService } from '../notifications/notification.service.js';
import { tripService } from '../trips/trip.service.js';
import { emitTripUpdate } from '../socket.js';
import type { PlatformSettings } from '../settings/settings.service.js';

const dispatchService = new DispatchService();

/** Great-circle distance in km (haversine). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateBookingEstimate(
  data: Pick<CreateBookingDTO, 'pickupLat' | 'pickupLng' | 'destinationLat' | 'destinationLng'>,
  settings: Pick<PlatformSettings, 'baseRatePerKm' | 'minTripPrice'>,
) {
  const distanceKm = Math.max(1, haversineKm(data.pickupLat, data.pickupLng, data.destinationLat, data.destinationLng));
  return {
    distanceKm,
    estimatedPrice: Math.max(settings.minTripPrice, Math.round(distanceKm * settings.baseRatePerKm)),
    durationMinutes: Math.round((distanceKm / 45) * 60),
  };
}

export class BookingService {
  async estimateBooking(data: Pick<CreateBookingDTO, 'pickupLat' | 'pickupLng' | 'destinationLat' | 'destinationLng'>) {
    const { settingsService } = await import('../settings/settings.service.js');
    return calculateBookingEstimate(data, await settingsService.getSettings());
  }

  async createBooking(customerId: string, data: CreateBookingDTO): Promise<BookingDTO> {
    const bookingId = crypto.randomUUID();

    // Real distance estimate from coordinates, priced from platform settings
    const { settingsService } = await import('../settings/settings.service.js');
    const settings = await settingsService.getSettings();

    const { distanceKm, estimatedPrice, durationMinutes } = calculateBookingEstimate(data, settings);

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
      notes: data.notes ?? null,
      plannedDistanceKm: Math.round(distanceKm * 10) / 10,
      plannedDurationMinutes: durationMinutes,
      estimatedPrice,
    });

    await db.insert(bookingEvents).values({
      id: crypto.randomUUID(),
      bookingId,
      fromState: 'DRAFT',
      toState: 'REQUESTED',
      triggeredBy: customerId,
    });

    // Trigger dispatch
    setTimeout(() => {
      dispatchService.triggerDispatch(bookingId).catch(console.error);
    }, 100);

    return this.getBookingById(bookingId);
  }

  async getCustomerBookings(customerId: string): Promise<BookingDTO[]> {
    const records = await db.select().from(bookings).where(eq(bookings.customerId, customerId));
    return Promise.all(records.map((r) => this.toDTO(r)));
  }

  async getBookingById(bookingId: string): Promise<BookingDTO> {
    const records = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (records.length === 0) throw new NotFoundError('Booking not found');
    return this.toDTO(records[0]);
  }

  async getBookingForCustomer(bookingId: string, customerId: string): Promise<BookingDTO> {
    const records = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.customerId, customerId)))
      .limit(1);
    if (records.length === 0) throw new NotFoundError('Booking not found');
    return this.toDTO(records[0]);
  }

  async getDriverPendingDispatches(driverId: string): Promise<DispatchRequestDTO[]> {
    const records = await db
      .select({
        dispatch: dispatchRequests,
        booking: bookings,
      })
      .from(dispatchRequests)
      .innerJoin(bookings, eq(dispatchRequests.bookingId, bookings.id))
      .where(and(eq(dispatchRequests.driverId, driverId), eq(dispatchRequests.status, 'PENDING')));

    return records.map((r) => ({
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

  async getDriverBookings(driverId: string): Promise<BookingDTO[]> {
    const records = await db.select().from(bookings).where(eq(bookings.driverId, driverId));
    return Promise.all(records.map((r) => this.toDTO(r)));
  }

  async getActiveTrip(driverId: string): Promise<BookingDTO | null> {
    const records = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.driverId, driverId),
          or(
            eq(bookings.status, 'DRIVER_ASSIGNED'),
            eq(bookings.status, 'DRIVER_EN_ROUTE'),
            eq(bookings.status, 'DRIVER_ARRIVED'),
            eq(bookings.status, 'INSPECTION_PENDING'),
            eq(bookings.status, 'INSPECTION_COMPLETED'),
            eq(bookings.status, 'HANDOVER_PENDING'),
            eq(bookings.status, 'VEHICLE_HANDED_OVER'),
            eq(bookings.status, 'TRIP_STARTED'),
            eq(bookings.status, 'TRIP_IN_PROGRESS'),
            eq(bookings.status, 'TRIP_PAUSED'),
            eq(bookings.status, 'DESTINATION_REACHED'),
            eq(bookings.status, 'FINAL_INSPECTION_PENDING'),
            eq(bookings.status, 'FINAL_INSPECTION_COMPLETED')
          )
        )
      )
      .limit(1);

    if (records.length === 0) return null;
    return this.toDTO(records[0]);
  }

  async getActiveBookingForCustomer(customerId: string): Promise<BookingDTO | null> {
    const records = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.customerId, customerId),
          or(
            eq(bookings.status, 'REQUESTED'),
            eq(bookings.status, 'SEARCHING_DRIVER'),
            eq(bookings.status, 'DRIVER_ASSIGNED'),
            eq(bookings.status, 'DRIVER_EN_ROUTE'),
            eq(bookings.status, 'DRIVER_ARRIVED'),
            eq(bookings.status, 'INSPECTION_PENDING'),
            eq(bookings.status, 'INSPECTION_COMPLETED'),
            eq(bookings.status, 'HANDOVER_PENDING'),
            eq(bookings.status, 'VEHICLE_HANDED_OVER'),
            eq(bookings.status, 'TRIP_STARTED'),
            eq(bookings.status, 'TRIP_IN_PROGRESS'),
            eq(bookings.status, 'TRIP_PAUSED'),
            eq(bookings.status, 'DESTINATION_REACHED'),
            eq(bookings.status, 'FINAL_INSPECTION_PENDING'),
            eq(bookings.status, 'FINAL_INSPECTION_COMPLETED')
          )
        )
      )
      .orderBy(bookings.createdAt)
      .limit(1);

    if (records.length === 0) return null;
    return this.toDTO(records[0]);
  }

  /**
   * Transition a booking to a valid next state.
   * Authorization: customer may cancel; assigned driver advances trip states.
   */
  async transitionBooking(input: {
    actorUserId: string;
    actorRoles: string[];
    bookingId: string;
    toState: BookingState;
    metadata?: Record<string, unknown>;
  }): Promise<BookingDTO> {
    const { actorUserId, actorRoles, bookingId, toState, metadata } = input;

    const records = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (records.length === 0) throw new NotFoundError('Booking not found');
    const booking = records[0];

    const isCustomer = actorRoles.includes('CUSTOMER');
    const isDriver = actorRoles.includes('DRIVER');
    const isAdmin = actorRoles.includes('ADMIN');

    // Resolve driver record if actor is a driver
    let actorDriverId: string | null = null;
    if (isDriver) {
      const driverRecords = await db.select().from(drivers).where(eq(drivers.userId, actorUserId)).limit(1);
      if (driverRecords.length === 0) throw new NotFoundError('Driver profile not found');
      actorDriverId = driverRecords[0].id;
    }

    // Access control
    if (isCustomer && booking.customerId !== actorUserId) throw new NotFoundError('Booking not found');
    if (isDriver && booking.driverId !== actorDriverId) throw new NotFoundError('Booking not found');

    // State machine validation
    // Admins can force-cancel from any non-terminal state except TRIP_COMPLETED/REPORT_READY/DISPUTED
    // (those go through dispute resolution path)
    const ADMIN_CANCEL_BLOCKED_FROM = ['TRIP_COMPLETED', 'REPORT_PROCESSING', 'REPORT_READY', 'DISPUTED', 'CANCELLED'];
    const isAdminCancelOverride =
      isAdmin &&
      toState === 'CANCELLED' &&
      !ADMIN_CANCEL_BLOCKED_FROM.includes(booking.status);

    const allowed = BOOKING_TRANSITIONS[booking.status] ?? [];
    if (!allowed.includes(toState) && !isAdminCancelOverride) {
      throw new ConflictError(`Cannot transition booking from ${booking.status} to ${toState}`);
    }

    // Cancellation requires reason from customer; admin override gets a default note
    if (toState === 'CANCELLED' && !isAdmin) {
      if (!metadata?.reason) throw new BadRequestError('Cancellation reason is required');
    }

    const fromState = booking.status;
    const now = new Date();

    // Track whether this is a forced admin override (not a normal state-machine cancel)
    const MID_TRIP_STATES = [
      'DRIVER_EN_ROUTE', 'DRIVER_ARRIVED', 'INSPECTION_PENDING', 'INSPECTION_COMPLETED',
      'HANDOVER_PENDING', 'VEHICLE_HANDED_OVER', 'TRIP_STARTED', 'TRIP_IN_PROGRESS',
      'TRIP_PAUSED', 'DESTINATION_REACHED', 'FINAL_INSPECTION_PENDING', 'FINAL_INSPECTION_COMPLETED',
    ];
    const isMidTripAdminCancel = isAdminCancelOverride && MID_TRIP_STATES.includes(fromState);

    await db.transaction(async (tx) => {
      const updates: Record<string, unknown> = { status: toState, updatedAt: now };
      if (toState === 'CANCELLED') {
        updates.cancelledAt = now;
        updates.cancellationReason = (metadata?.reason as string) ?? (isAdmin ? 'Cancelled by admin override' : null);
      }
      await tx.update(bookings).set(updates).where(eq(bookings.id, bookingId));

      await tx.insert(bookingEvents).values({
        id: crypto.randomUUID(),
        bookingId,
        fromState,
        toState,
        triggeredBy: isDriver && actorDriverId ? actorDriverId : actorUserId,
        metadata: {
          ...(typeof metadata === 'object' && metadata !== null ? metadata : {}),
          ...(isAdminCancelOverride ? { isForcedAdminCancel: true } : {}),
          ...(isMidTripAdminCancel ? {
            midTripWarning: `Booking was force-cancelled by admin from state '${fromState}'. Physical vehicle handover may require manual reconciliation.`,
          } : {}),
        },
      });
    });

    // Realtime trip state broadcast for connected tracking clients
    emitTripUpdate(bookingId, { status: toState, from: fromState });

    // Side effects after commit
    if (toState === 'TRIP_STARTED') {
      await tripService.createTrip(bookingId);
    }
    if (toState === 'TRIP_COMPLETED') {
      const tripRecords = await db.select().from(trips).where(eq(trips.bookingId, bookingId)).limit(1);
      if (tripRecords.length > 0) {
        await tripService.completeTrip(tripRecords[0].id);
        // Queue report
        const { reports } = await import('../db/schema.js');
        const existingReport = await db.select().from(reports).where(eq(reports.bookingId, bookingId)).limit(1);
        if (existingReport.length === 0) {
          await db.insert(reports).values({
            id: crypto.randomUUID(),
            bookingId,
            tripId: tripRecords[0].id,
            status: 'QUEUED',
          });
        }
      }
    }

    // Notifications
    const tripTypeLabel = booking.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle delivery' : 'Personal driver';
    const stateLabel = toState.replace(/_/g, ' ').toLowerCase();
    if (isDriver && actorDriverId) {
      await notificationService.create({
        userId: booking.customerId,
        title: 'Trip update',
        body: `Your ${tripTypeLabel.toLowerCase()} booking is now: ${stateLabel}.`,
        type: 'BOOKING_UPDATE',
        referenceId: bookingId,
        referenceType: 'BOOKING',
      });
    } else if (isCustomer) {
      const driverRecords = await db.select().from(drivers).where(eq(drivers.id, booking.driverId ?? '')).limit(1);
      if (driverRecords.length > 0) {
        await notificationService.create({
          userId: driverRecords[0].userId,
          title: 'Booking update',
          body: `Your trip booking is now: ${stateLabel}.`,
          type: 'BOOKING_UPDATE',
          referenceId: bookingId,
          referenceType: 'BOOKING',
        });
      }
    }

    return this.toDTO((await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1))[0]);
  }

  async cancelBooking(customerId: string, bookingId: string, reason: string): Promise<BookingDTO> {
    return this.transitionBooking({
      actorUserId: customerId,
      actorRoles: ['CUSTOMER'],
      bookingId,
      toState: 'CANCELLED',
      metadata: { reason },
    });
  }

  private async toDTO(r: typeof bookings.$inferSelect): Promise<BookingDTO> {
    // Enrich with driver + vehicle names for display
    let driverName: string | null = null;
    let vehicleLabel: string | null = null;
    let driverRating: number | null = null;
    let driverPhone: string | null = null;
    let customerPhone: string | null = null;

    const { users } = await import('../db/schema.js');

    // Customer details
    const customerRecords = await db.select().from(users).where(eq(users.id, r.customerId)).limit(1);
    if (customerRecords.length > 0) {
      customerPhone = customerRecords[0].phone ?? null;
    }

    if (r.driverId) {
      const driverRecords = await db.select().from(drivers).where(eq(drivers.id, r.driverId)).limit(1);
      if (driverRecords.length > 0) {
        driverRating = driverRecords[0].rating > 0 ? driverRecords[0].rating : null;
        const userRecords = await db.select().from(users).where(eq(users.id, driverRecords[0].userId)).limit(1);
        if (userRecords.length > 0) {
          driverName = `${userRecords[0].firstName} ${userRecords[0].lastName}`;
          driverPhone = userRecords[0].phone ?? null;
        }
      }
    }

    const { vehicles } = await import('../db/schema.js');
    const vehicleRecords = await db.select().from(vehicles).where(eq(vehicles.id, r.vehicleId)).limit(1);
    if (vehicleRecords.length > 0) {
      const v = vehicleRecords[0];
      vehicleLabel = `${v.make} ${v.model} · ${v.registrationNumber}`;
    }

    return {
      id: r.id,
      customerId: r.customerId,
      vehicleId: r.vehicleId,
      driverId: r.driverId ?? null,
      driverName,
      driverRating,
      driverPhone,
      vehicleLabel,
      vehicleType: vehicleRecords.length > 0 ? vehicleRecords[0].vehicleType : null,
      customerPhone,
      tripType: r.tripType,
      status: r.status,
      pickupAddress: r.pickupAddress,
      pickupLat: r.pickupLat,
      pickupLng: r.pickupLng,
      destinationAddress: r.destinationAddress,
      destinationLat: r.destinationLat,
      destinationLng: r.destinationLng,
      scheduledAt: r.scheduledAt ? r.scheduledAt.toISOString() : null,
      notes: r.notes ?? null,
      plannedDistanceKm: r.plannedDistanceKm ?? null,
      plannedDurationMinutes: r.plannedDurationMinutes ?? null,
      estimatedPrice: r.estimatedPrice ?? null,
      finalPrice: r.finalPrice ?? null,
      cancellationReason: r.cancellationReason ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }
}
