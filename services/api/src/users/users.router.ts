import { Router } from 'express';

export const usersRouter = Router();

// GET /api/v1/users/me
usersRouter.get('/me', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/users/me
usersRouter.patch('/me', async (req, res, next) => {
  try {
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Not yet implemented.' } });
  } catch (err) { next(err); }
});
