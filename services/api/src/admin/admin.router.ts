import { Router, Request, Response, NextFunction } from 'express';
import { AdminService } from './admin.service.js';
import { settingsService } from '../settings/settings.service.js';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { z } from 'zod';

export const adminRouter = Router();
const adminService = new AdminService();

// All admin routes require ADMIN role
adminRouter.use(requireAuth, requireRole(['ADMIN']));

// ─── Platform settings ───
adminRouter.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await settingsService.getSettings() });
  } catch (err) { next(err); }
});

const UpdateSettingsSchema = z.object({
  baseRatePerKm: z.number().positive().optional(),
  minTripPrice: z.number().positive().optional(),
  dispatchWindowMinutes: z.number().positive().optional(),
  maxDispatchCandidates: z.number().int().positive().optional(),
});

adminRouter.put('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = UpdateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: 'Invalid settings data', details: parsed.error.format() } });
    }
    const result = await settingsService.updateSettings(req.user!.id, parsed.data);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

adminRouter.get('/overview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.overview() });
  } catch (err) { next(err); }
});

adminRouter.get('/trips/live', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.liveTrips() });
  } catch (err) { next(err); }
});

adminRouter.get('/drivers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.listDrivers() });
  } catch (err) { next(err); }
});

const VerifySchema = z.object({
  approve: z.boolean(),
  rejectionReason: z.string().max(500).optional(),
});

// PATCH /api/v1/admin/drivers/:id/verify
adminRouter.patch('/drivers/:id/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = VerifySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: 'Invalid data', details: parsed.error.format() } });
    }
    const result = await adminService.verifyDriver(req.params.id as string, parsed.data.approve, parsed.data.rejectionReason);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

adminRouter.get('/dispatch', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.dispatchQueue() });
  } catch (err) { next(err); }
});

adminRouter.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.listUsers() });
  } catch (err) { next(err); }
});

adminRouter.get('/vehicles', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.listVehicles() });
  } catch (err) { next(err); }
});

adminRouter.get('/inspections', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.listInspections() });
  } catch (err) { next(err); }
});

adminRouter.get('/ai-findings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.listAiFindings() });
  } catch (err) { next(err); }
});

adminRouter.get('/reports', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ReportService } = await import('../reports/report.service.js');
    res.status(200).json({ success: true, data: await new ReportService().listAll() });
  } catch (err) { next(err); }
});

adminRouter.get('/disputes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.listDisputes() });
  } catch (err) { next(err); }
});

const ResolveSchema = z.object({ resolution: z.string().min(3).max(2000) });

adminRouter.post('/disputes/:bookingId/resolve', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = ResolveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: 'Invalid data' } });
    }
    const result = await adminService.resolveDispute(req.params.bookingId as string, parsed.data.resolution);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

adminRouter.get('/analytics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ success: true, data: await adminService.analytics() });
  } catch (err) { next(err); }
});

// Admin support tickets
adminRouter.get('/support', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { supportTickets } = await import('../db/schema.js');
    const { db } = await import('../db/index.js');
    const { desc } = await import('drizzle-orm');
    const records = await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
    res.status(200).json({
      success: true,
      data: records.map((t) => ({
        id: t.id,
        userId: t.userId,
        bookingId: t.bookingId,
        subject: t.subject,
        description: t.description,
        status: t.status,
        priority: t.priority,
        createdAt: t.createdAt.toISOString(),
      })),
    });
  } catch (err) { next(err); }
});

const TicketStatusSchema = z.object({ status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) });

adminRouter.patch('/support/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = TicketStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'Invalid status' } });
    const { supportTickets } = await import('../db/schema.js');
    const { db } = await import('../db/index.js');
    const { eq } = await import('drizzle-orm');
    await db.update(supportTickets).set({ status: parsed.data.status, updatedAt: new Date() }).where(eq(supportTickets.id, req.params.id as string));
    res.status(200).json({ success: true });
  } catch (err) { next(err); }
});

const CancelBookingSchema = z.object({
  reason: z.string().max(500).optional(),
});

const ReassignDriverSchema = z.object({
  driverId: z.string().min(1),
});

const AdminTransitionSchema = z.object({
  toState: z.string().min(1),
  metadata: z.record(z.unknown()).optional(),
});

// Admin Booking Management
adminRouter.get('/bookings/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.getBookingDetail(req.params.id as string);
    res.status(200).json({ success: true, data });
  } catch (err) { next(err); }
});

adminRouter.post('/bookings/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = CancelBookingSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'Invalid data' } });
    const result = await adminService.cancelBooking(req.user!.id, req.params.id as string, parsed.data.reason);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

adminRouter.post('/bookings/:id/reassign-driver', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = ReassignDriverSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'Invalid driver id' } });
    const result = await adminService.reassignDriver(req.user!.id, req.params.id as string, parsed.data.driverId);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

adminRouter.post('/bookings/:id/transition', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = AdminTransitionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'Invalid transition data' } });
    const result = await adminService.forceTransitionBooking(req.user!.id, req.params.id as string, parsed.data.toState, parsed.data.metadata);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

