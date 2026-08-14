import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../auth/auth.middleware.js';
import { UserService } from './user.service.js';
import { z } from 'zod';

export const usersRouter = Router();
const userService = new UserService();

const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().min(8).max(20).optional(),
  avatarUrl: z.string().url().optional(),
});

usersRouter.use(requireAuth);

usersRouter.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await userService.getProfile(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

usersRouter.patch('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = UpdateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: 'Invalid profile data', details: parsed.error.format() } });
    }
    const result = await userService.updateProfile(req.user!.id, parsed.data);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});
