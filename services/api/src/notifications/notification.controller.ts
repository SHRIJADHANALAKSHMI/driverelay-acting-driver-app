import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../auth/auth.middleware.js';
import { notificationService } from './notification.service.js';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

notificationRouter.post('/push-token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const platform = typeof req.body?.platform === 'string' ? req.body.platform.trim() : '';
    if (!token || !platform) { res.status(400).json({ success: false, error: { message: 'A push token and platform are required.' } }); return; }
    await notificationService.registerPushToken(req.user!.id, token, platform);
    res.status(204).send();
  } catch (error) { next(error); }
});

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
