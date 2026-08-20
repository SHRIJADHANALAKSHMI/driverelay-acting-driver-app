export interface PlaceSelection {
  label: string;
  lat: number;
  lng: number;
}

export const ADDRESS_PRESETS: PlaceSelection[] = [
  { label: 'Airport Terminal', lat: 12.9941, lng: 80.1709 },
  { label: 'Central Railway Station', lat: 13.0827, lng: 80.2707 },
  { label: 'IT Park / OMR', lat: 12.9896, lng: 80.2489 },
  { label: 'Shopping Mall', lat: 13.0569, lng: 80.2572 },
];

export function isResolvedPlace(value: Partial<PlaceSelection> | null | undefined): value is PlaceSelection {
  return Boolean(
    value &&
      typeof value.label === 'string' &&
      value.label.trim() &&
      typeof value.lat === 'number' &&
      Number.isFinite(value.lat) &&
      value.lat >= -90 &&
      value.lat <= 90 &&
      typeof value.lng === 'number' &&
      Number.isFinite(value.lng) &&
      value.lng >= -180 &&
      value.lng <= 180,
  );
}

export function placeFromSuggestion(value: PlaceSelection): PlaceSelection {
  if (!isResolvedPlace(value)) throw new Error('Invalid place suggestion');
  return { label: value.label.trim(), lat: value.lat, lng: value.lng };
}
