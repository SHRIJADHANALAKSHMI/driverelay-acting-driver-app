import { imageExtensionForMime } from './storage.js';

export function validateImageUpload(mimeType: string, sizeBytes: number, maxBytes: number): { valid: true } | { valid: false; reason: string } {
  if (!imageExtensionForMime(mimeType)) return { valid: false, reason: 'Only JPEG, PNG, and WebP images are supported' };
  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) return { valid: false, reason: `Image exceeds the ${maxBytes}-byte upload limit` };
  return { valid: true };
}
