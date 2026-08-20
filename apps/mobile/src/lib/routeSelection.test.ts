import { describe, expect, it } from 'vitest';
import { ADDRESS_PRESETS, isResolvedPlace, placeFromSuggestion } from './routeSelection';

describe('route selection helpers', () => {
  it('accepts only a place with finite geographic coordinates', () => {
    expect(isResolvedPlace({ label: 'A', lat: 13, lng: 80 })).toBe(true);
    expect(isResolvedPlace({ label: 'A', lat: 13, lng: undefined as never })).toBe(false);
  });

  it('maps a search result to a stored place selection', () => {
    expect(placeFromSuggestion({ label: 'Airport', lat: 12.99, lng: 80.16 })).toEqual({ label: 'Airport', lat: 12.99, lng: 80.16 });
  });

  it('provides coordinates for fixed destination presets', () => {
    expect(ADDRESS_PRESETS).toHaveLength(4);
    expect(ADDRESS_PRESETS.every(isResolvedPlace)).toBe(true);
  });
});
