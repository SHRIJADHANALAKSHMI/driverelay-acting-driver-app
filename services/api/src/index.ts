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
import { AppError } from './common/errors.js';
import { requireAuth, requireRole } from './auth/auth.middleware.js';
import http from 'http';
import { initSocket } from './socket.js';

const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: config.cors.origin, credentials: true }));
app.use(compression());
app.use(express.json());

// Health Checks
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'driverelay-api', version: '0.1.0' });
});
app.get('/health/live', (req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', (req, res) => res.json({ status: 'ok', db: 'ok' })); // TODO: Add real DB check

// Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/vehicles', vehicleRouter);
app.use('/api/v1/drivers', driverRouter);
app.use('/api/v1/bookings', bookingRouter);
app.use('/api/v1/inspections', inspectionRouter);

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
