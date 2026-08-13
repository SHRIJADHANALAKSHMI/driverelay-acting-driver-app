import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service.js';
import { RegisterCustomerSchema, RegisterDriverSchema, LoginSchema } from '@driverelay/shared';
import { BadRequestError } from '../common/errors.js';

export const authRouter = Router();
const authService = new AuthService();

authRouter.post('/register/customer', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = RegisterCustomerSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new BadRequestError('Invalid registration data', parsedData.error.format());
    }

    const result = await authService.registerCustomer(parsedData.data);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/register/driver', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = RegisterDriverSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new BadRequestError('Invalid registration data', parsedData.error.format());
    }

    const result = await authService.registerDriver(parsedData.data);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = LoginSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new BadRequestError('Invalid login data', parsedData.error.format());
    }

    const result = await authService.login(parsedData.data);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});
