import { Router } from 'express';

export const driversRouter = Router();

// GET /api/v1/drivers/me
driversRouter.get('/me', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/drivers/availability
driversRouter.patch('/availability', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/drivers/verification
driversRouter.post('/verification', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});
