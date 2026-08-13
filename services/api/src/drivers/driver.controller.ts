import { Router, Request, Response, NextFunction } from 'express';
import { DriverService } from './driver.service.js';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { SubmitVerificationSchema } from '@driverelay/shared';
import { BadRequestError } from '../common/errors.js';

export const driverRouter = Router();
const driverService = new DriverService();

// All driver routes require DRIVER role
driverRouter.use(requireAuth, requireRole(['DRIVER']));

driverRouter.post('/verification', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = SubmitVerificationSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new BadRequestError('Invalid verification data', parsedData.error.format());
    }

    const userId = req.user!.id;
    await driverService.submitVerification(userId, parsedData.data);
    
    res.status(200).json({
      success: true,
      message: 'Verification documents submitted successfully',
    });
  } catch (error) {
    next(error);
  }
});

driverRouter.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const result = await driverService.getProfile(userId);
    
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});
