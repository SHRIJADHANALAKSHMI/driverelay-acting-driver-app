import { Router } from 'express';

export const vehiclesRouter = Router();

// GET /api/v1/vehicles
vehiclesRouter.get('/', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/vehicles
vehiclesRouter.post('/', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/vehicles/:id
vehiclesRouter.get('/:id', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});
