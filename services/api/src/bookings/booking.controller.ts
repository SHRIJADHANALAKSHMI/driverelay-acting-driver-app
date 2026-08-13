import { Router, Request, Response, NextFunction } from 'express';
import { BookingService } from './booking.service.js';
import { DispatchService } from '../dispatch/dispatch.service.js';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { CreateBookingSchema } from '@driverelay/shared';
import { BadRequestError } from '../common/errors.js';
import { db } from '../db/index.js';
import { drivers } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export const bookingRouter = Router();
const bookingService = new BookingService();
const dispatchService = new DispatchService();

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

// Get Active Trip (Driver)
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

// List Pending Dispatches (Driver)
bookingRouter.get('/dispatch', requireAuth, requireRole(['DRIVER']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    // We need to resolve userId to driverId
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
    if (driverRecord.length === 0) return res.status(200).json({ success: true, data: [] });
    
    const driverId = driverRecord[0].id;
    const result = await bookingService.getDriverPendingDispatches(driverId);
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
