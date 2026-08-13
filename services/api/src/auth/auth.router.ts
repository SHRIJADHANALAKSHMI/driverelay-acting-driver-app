import { Router } from 'express';

export const authRouter = Router();

// POST /api/v1/auth/register
authRouter.post('/register', async (req, res, next) => {
  try {
    // TODO: Phase 2 — implement registration
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Registration not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/auth/login
authRouter.post('/login', async (req, res, next) => {
  try {
    // TODO: Phase 2 — implement login
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Login not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/auth/refresh
authRouter.post('/refresh', async (req, res, next) => {
  try {
    // TODO: Phase 2 — implement token refresh
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Token refresh not yet implemented.' } });
  } catch (err) { next(err); }
});

// POST /api/v1/auth/logout
authRouter.post('/logout', async (req, res, next) => {
  try {
    // TODO: Phase 2 — implement logout
    res.status(501).json({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'Logout not yet implemented.' } });
  } catch (err) { next(err); }
});
