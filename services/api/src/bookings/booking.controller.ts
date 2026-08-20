import { Router, Request, Response, NextFunction } from 'express';
import { BookingService } from './booking.service.js';
import { DispatchService } from '../dispatch/dispatch.service.js';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { CreateBookingSchema, BOOKING_STATES } from '@driverelay/shared';
import { BadRequestError } from '../common/errors.js';
import { db } from '../db/index.js';
import { drivers } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

export const bookingRouter = Router();
const bookingService = new BookingService();
const dispatchService = new DispatchService();

const TransitionSchema = z.object({
  toState: z.enum(BOOKING_STATES as unknown as [string, ...string[]]),
  metadata: z.record(z.unknown()).optional(),
});

const EstimateQuerySchema = z.object({
  pickupLat: z.coerce.number().finite().gte(-90).lte(90),
  pickupLng: z.coerce.number().finite().gte(-180).lte(180),
  destinationLat: z.coerce.number().finite().gte(-90).lte(90),
  destinationLng: z.coerce.number().finite().gte(-180).lte(180),
});

// Create Booking (Customer)
bookingRouter.post('/', requireAuth, requireRole(['CUSTOMER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = CreateBookingSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new BadRequestError('Invalid booking data', parsedData.error.format());
    }
    const userId = req.user!.id;
    const result = await bookingService.createBooking(userId, parsedData.data);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

bookingRouter.get('/estimate', requireAuth, requireRole(['CUSTOMER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = EstimateQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new BadRequestError('Invalid estimate coordinates', parsed.error.format());
    const result = await bookingService.estimateBooking(parsed.data);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// List Bookings (Customer)
bookingRouter.get('/', requireAuth, requireRole(['CUSTOMER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const result = await bookingService.getCustomerBookings(userId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Get Active Trip (Driver) — must be declared before /:id
bookingRouter.get('/active', requireAuth, requireRole(['DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    if (driverRecord.length === 0) return res.status(200).json({ success: true, data: null });

    const driverId = driverRecord[0].id;
    const result = await bookingService.getActiveTrip(driverId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Driver trip history
bookingRouter.get('/active/history', requireAuth, requireRole(['DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, req.user!.id)).limit(1);
    if (driverRecord.length === 0) return res.status(200).json({ success: true, data: [] });
    const result = await bookingService.getDriverBookings(driverRecord[0].id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Get Active Booking (Customer)
bookingRouter.get('/active/customer', requireAuth, requireRole(['CUSTOMER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await bookingService.getActiveBookingForCustomer(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// List Pending Dispatches (Driver) — must be declared before /:id
bookingRouter.get('/dispatch', requireAuth, requireRole(['DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    if (driverRecord.length === 0) return res.status(200).json({ success: true, data: [] });

    const driverId = driverRecord[0].id;
    const result = await bookingService.getDriverPendingDispatches(driverId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Get Booking by ID (Customer / Driver / Admin)
bookingRouter.get('/:id', requireAuth, requireRole(['CUSTOMER', 'DRIVER', 'ADMIN']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roles = req.user!.roles;
    let result;
    if (roles.includes('CUSTOMER')) {
      result = await bookingService.getBookingForCustomer(req.params.id as string, req.user!.id);
    } else {
      result = await bookingService.getBookingById(req.params.id as string);
    }
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Transition booking state (customer or assigned driver)
bookingRouter.post('/:id/transition', requireAuth, requireRole(['CUSTOMER', 'DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = TransitionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError('Invalid transition data', parsed.error.format());
    }
    const result = await bookingService.transitionBooking({
      actorUserId: req.user!.id,
      actorRoles: req.user!.roles,
      bookingId: req.params.id as string,
      toState: parsed.data.toState as never,
      metadata: parsed.data.metadata,
    });
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Cancel booking (Customer)
bookingRouter.post('/:id/cancel', requireAuth, requireRole(['CUSTOMER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reason = (req.body?.reason as string) ?? 'Cancelled by customer';
    const result = await bookingService.cancelBooking(req.user!.id, req.params.id as string, reason);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Accept Dispatch (Driver)
bookingRouter.post('/dispatch/:id/accept', requireAuth, requireRole(['DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    await dispatchService.acceptDispatch(userId, req.params.id as string);
    res.status(200).json({ success: true, message: 'Job accepted' });
  } catch (error) {
    next(error);
  }
});

// Reject Dispatch (Driver)
bookingRouter.post('/dispatch/:id/reject', requireAuth, requireRole(['DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    await dispatchService.rejectDispatch(userId, req.params.id as string);
    res.status(200).json({ success: true, message: 'Job rejected' });
  } catch (error) {
    next(error);
  }
});
