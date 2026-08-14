import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../auth/auth.middleware.js';
import { notificationService } from './notification.service.js';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

notificationRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await notificationService.list(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

notificationRouter.get('/unread-count', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const unread = await notificationService.unreadCount(req.user!.id);
    res.status(200).json({ success: true, data: { unread } });
  } catch (error) {
    next(error);
  }
});

notificationRouter.patch('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await notificationService.markRead(req.user!.id, req.params.id as string);
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
});

notificationRouter.post('/read-all', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await notificationService.markAllRead(req.user!.id);
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
});
