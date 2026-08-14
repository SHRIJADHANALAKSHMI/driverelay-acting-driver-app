import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { ReportService } from './report.service.js';

export const reportsRouter = Router();
const reportService = new ReportService();

// Customer: list own reports
reportsRouter.get('/', requireAuth, requireRole(['CUSTOMER', 'DRIVER', 'ADMIN']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roles = req.user!.roles;
    if (roles.includes('ADMIN')) {
      const result = await reportService.listAll();
      res.status(200).json({ success: true, data: result });
      return;
    }
    if (roles.includes('DRIVER')) {
      const { db } = await import('../db/index.js');
      const { drivers } = await import('../db/schema.js');
      const { eq } = await import('drizzle-orm');
      const driverRecords = await db.select().from(drivers).where(eq(drivers.userId, req.user!.id)).limit(1);
      const result = driverRecords.length === 0 ? [] : await reportService.listForDriver(driverRecords[0].id);
      res.status(200).json({ success: true, data: result });
      return;
    }
    const result = await reportService.listForCustomer(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Customer: get own report detail
reportsRouter.get('/:id', requireAuth, requireRole(['CUSTOMER', 'DRIVER', 'ADMIN']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const roles = req.user!.roles;
    const result = await reportService.getById(req.params.id as string, roles.includes('CUSTOMER') ? req.user!.id : undefined);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});
