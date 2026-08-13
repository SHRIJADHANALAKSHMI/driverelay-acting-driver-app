import { Router } from 'express';

export const tripsRouter = Router();

// GET /api/v1/trips/:id
tripsRouter.get('/:id', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/trips/:id/locations
tripsRouter.post('/:id/locations', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/trips/:id/locations
tripsRouter.get('/:id/locations', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/trips/:id/report
tripsRouter.get('/:id/report', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});
