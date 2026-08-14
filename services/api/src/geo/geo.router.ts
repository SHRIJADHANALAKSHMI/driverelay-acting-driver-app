import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../auth/auth.middleware.js';
import { config } from '../config/env.js';
import axios from 'axios';

export const geoRouter = Router();

export interface PlaceSuggestion {
  label: string;
  lat: number;
  lng: number;
}

// GET /api/v1/geo/search?q=<query>
geoRouter.get('/search', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  const query = (req.query.q as string || '').trim();
  if (!query || query.length < 3) {
    return res.status(200).json({ success: true, data: [] });
  }

  // 1. Try Google Maps Geocoding API if key is configured
  if (config.googleMapsApiKey) {
    try {
      const googleUrl = 'https://maps.googleapis.com/maps/api/geocode/json';
      const googleRes = await axios.get(googleUrl, {
        params: {
          address: query,
          key: config.googleMapsApiKey,
          components: 'country:IN', // Prioritize India context where DriveRelay operates
        },
        timeout: 5000,
      });

      if (googleRes.data?.results && Array.isArray(googleRes.data.results)) {
        const places: PlaceSuggestion[] = googleRes.data.results.map((r: any) => ({
          label: r.formatted_address,
          lat: r.geometry.location.lat,
          lng: r.geometry.location.lng,
        }));

        return res.status(200).json({ success: true, data: places, source: 'google' });
      }
    } catch (err: any) {
      console.warn('Google Maps Geocoding API request failed, falling back to Nominatim:', err.message);
    }
  }

  // 2. Fallback to OpenStreetMap Nominatim server-side with standard User-Agent header
  try {
    const nominatimUrl = 'https://nominatim.openstreetmap.org/search';
    const nominatimRes = await axios.get(nominatimUrl, {
      params: {
        format: 'json',
        limit: 5,
        q: query,
      },
      headers: {
        'User-Agent': 'DriveRelay/0.2.0 (geocoding@driverelay.com)',
        Accept: 'application/json',
      },
      timeout: 5000,
    });

    if (Array.isArray(nominatimRes.data)) {
      const places: PlaceSuggestion[] = nominatimRes.data.map((d: any) => ({
        label: d.display_name,
        lat: parseFloat(d.lat),
        lng: parseFloat(d.lon),
      }));

      return res.status(200).json({ success: true, data: places, source: 'nominatim' });
    }

    return res.status(200).json({ success: true, data: [] });
  } catch (fallbackErr: any) {
    console.error('Nominatim geocoding error:', fallbackErr.message);
    return res.status(200).json({ success: true, data: [] });
  }
});
