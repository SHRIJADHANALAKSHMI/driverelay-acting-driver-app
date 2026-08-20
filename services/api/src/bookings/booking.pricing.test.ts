import { describe, expect, it } from 'vitest';
import { calculateBookingEstimate } from './booking.service.js';

describe('calculateBookingEstimate', () => {
  it('uses the minimum fare and shared distance formula', () => {
    const estimate = calculateBookingEstimate(
      { pickupLat: 13.0827, pickupLng: 80.2707, destinationLat: 13.0405, destinationLng: 80.2337 },
      { baseRatePerKm: 20, minTripPrice: 350 },
    );

    expect(estimate.distanceKm).toBeGreaterThan(1);
    expect(estimate.estimatedPrice).toBe(Math.max(350, Math.round(estimate.distanceKm * 20)));
    expect(estimate.durationMinutes).toBe(Math.round((estimate.distanceKm / 45) * 60));
  });
});
