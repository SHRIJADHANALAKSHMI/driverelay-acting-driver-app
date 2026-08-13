import { Router, Request, Response, NextFunction } from 'express';
import { VehicleService } from './vehicle.service.js';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { AddVehicleSchema } from '@driverelay/shared';
import { BadRequestError } from '../common/errors.js';

export const vehicleRouter = Router();
const vehicleService = new VehicleService();

// All vehicle routes require CUSTOMER role
vehicleRouter.use(requireAuth, requireRole(['CUSTOMER']));

vehicleRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = AddVehicleSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new BadRequestError('Invalid vehicle data', parsedData.error.format());
    }

    const userId = req.user!.id;
    const result = await vehicleService.addVehicle(userId, parsedData.data);
    
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

vehicleRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const result = await vehicleService.getCustomerVehicles(userId);
    
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});
