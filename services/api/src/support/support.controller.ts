import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../auth/auth.middleware.js';
import { SupportService } from './support.service.js';
import { z } from 'zod';

export const supportRouter = Router();
const supportService = new SupportService();

const CreateTicketSchema = z.object({
  subject: z.string().min(3).max(255),
  description: z.string().min(10).max(5000),
  bookingId: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
});

supportRouter.use(requireAuth);

supportRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await supportService.listForUser(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

supportRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = CreateTicketSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: 'Invalid ticket data', details: parsed.error.format() } });
    }
    const result = await supportService.create({ userId: req.user!.id, ...parsed.data });
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

supportRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await supportService.getById(req.user!.id, req.params.id as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});
