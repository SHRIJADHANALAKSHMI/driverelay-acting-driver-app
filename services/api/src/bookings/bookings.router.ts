import { Router } from 'express';

export const bookingsRouter = Router();

// POST /api/v1/bookings
bookingsRouter.post('/', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/bookings
bookingsRouter.get('/', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/bookings/:id
bookingsRouter.get('/:id', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/bookings/:id/status
bookingsRouter.patch('/:id/status', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/bookings/:id/cancel
bookingsRouter.post('/:id/cancel', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});
