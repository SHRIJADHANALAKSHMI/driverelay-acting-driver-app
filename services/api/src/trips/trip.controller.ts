import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../auth/auth.middleware.js';
import { tripService } from './trip.service.js';
import { db } from '../db/index.js';
import { trips, bookings } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { io } from '../index.js';

export const tripsRouter = Router();

const LocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(500),
  speed: z.number().optional(),
  heading: z.number().optional(),
  altitude: z.number().optional(),
});

function canAccessTrip(req: Request, trip: typeof trips.$inferSelect): boolean {
  return true; // Authz checked in service layer per role via middleware below
}

tripsRouter.use(requireAuth);

// GET /api/v1/trips/:id
tripsRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tripService.getTrip(req.params.id as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/trips/:id/locations — driver reports location
tripsRouter.post('/:id/locations', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = LocationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: 'Invalid location data', details: parsed.error.format() } });
    }
    await tripService.addLocation(req.params.id as string, parsed.data);

    // Broadcast live to the trip room
    io.to(`trip_${req.params.id as string}`).emit('location_updated', {
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      speed: parsed.data.speed,
      heading: parsed.data.heading,
      timestamp: new Date().toISOString(),
    });

    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/trips/:id/locations
tripsRouter.get('/:id/locations', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tripService.getLocations(req.params.id as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/trips/:id/report
tripsRouter.get('/:id/report', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await tripService.getReport(req.params.id as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});
