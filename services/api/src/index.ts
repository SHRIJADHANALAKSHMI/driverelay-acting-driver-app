import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { config } from './config/env.js';
import { authRouter } from './auth/auth.controller.js';
import { vehicleRouter } from './vehicles/vehicle.controller.js';
import { driverRouter } from './drivers/driver.controller.js';
import { bookingRouter } from './bookings/booking.controller.js';
import { inspectionRouter } from './inspections/inspection.controller.js';
import { notificationRouter } from './notifications/notification.controller.js';
import { supportRouter } from './support/support.controller.js';
import { reportsRouter } from './reports/report.controller.js';
import { usersRouter } from './users/user.controller.js';
import { tripsRouter } from './trips/trip.controller.js';
import { adminRouter } from './admin/admin.router.js';
import { geoRouter } from './geo/geo.router.js';
import { AppError } from './common/errors.js';
import { requireAuth, requireRole } from './auth/auth.middleware.js';
import http from 'http';
import { initSocket } from './socket.js';
import { storageProvider } from './storage/storage.js';
import { db } from './db/index.js';
import { sql } from 'drizzle-orm';

const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: config.nodeEnv === 'development' ? true : config.cors.origin, credentials: true }));
app.use(compression());
app.use(express.json());

// Health Checks
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'driverelay-api', version: '0.2.0' });
});
app.get('/health/live', (req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', async (req, res) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({ status: 'ok', db: 'ok' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'unreachable' });
  }
});

// Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/vehicles', vehicleRouter);
app.use('/api/v1/drivers', driverRouter);
app.use('/api/v1/bookings', bookingRouter);
app.use('/api/v1/inspections', inspectionRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/support', supportRouter);
app.use('/api/v1/reports', reportsRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/trips', tripsRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/geo', geoRouter);

// Public pricing config — used by the booking flow for estimates
app.get('/api/v1/platform/config', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { settingsService } = await import('./settings/settings.service.js');
    const s = await settingsService.getSettings();
    res.json({
      success: true,
      data: { baseRatePerKm: s.baseRatePerKm, minTripPrice: s.minTripPrice },
    });
  } catch (err) { next(err); }
});


// Example protected route for testing
app.get('/api/v1/protected', requireAuth, (req, res) => {
  res.json({
    success: true,
    message: 'You have accessed a protected route!',
    user: req.user,
  });
});

app.get('/api/v1/admin-only', requireAuth, requireRole(['ADMIN']), (req, res) => {
  res.json({
    success: true,
    message: 'Welcome Admin!',
    user: req.user,
  });
});

// Error Handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err);
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { message: err.message, details: err.details } });
  } else {
    res.status(500).json({ error: { message: 'Internal Server Error' } });
  }
});

// Create HTTP server and attach Socket.io
const server = http.createServer(app);
export const io = initSocket(server);

const PORT = config.port;
server.listen(PORT, () => {
  console.log(`\n  DriveRelay API Server`);
  console.log(`  ──────────────────────────`);
  console.log(`  Environment: ${config.nodeEnv}`);
  console.log(`  Port:        ${PORT}`);
  console.log(`  TiDB Host:   ${config.tidb.host}`);
  console.log(`\n  Listening at http://localhost:${PORT}\n`);
});
