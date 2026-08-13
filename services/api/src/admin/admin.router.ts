import { Router } from 'express';

export const adminRouter = Router();

// GET /api/v1/admin/overview
adminRouter.get('/overview', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/admin/trips/live
adminRouter.get('/trips/live', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/admin/drivers
adminRouter.get('/drivers', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/admin/drivers/:id/verify
adminRouter.patch('/drivers/:id/verify', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// GET /api/v1/admin/dispatch
adminRouter.get('/dispatch', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});
