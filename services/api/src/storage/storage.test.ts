import { describe, expect, it } from 'vitest';
import { createStorageProvider, generateStorageKey, imageExtensionForMime } from './storage.js';

describe('storage provider', () => {
  it('generates an inspection-scoped UUID key with a validated image extension', () => {
    const key = generateStorageKey('inspection-1', 'image/jpeg');
    expect(key).toMatch(/^inspections\/inspection-1\/[0-9a-f-]{36}\.jpg$/);
    expect(imageExtensionForMime('application/pdf')).toBeNull();
  });

  it('selects local storage and rejects unimplemented R2', () => {
    expect(createStorageProvider({ provider: 'local', rootDir: 'tmp/uploads', nodeEnv: 'development' })).toBeTruthy();
    expect(() => createStorageProvider({ provider: 'r2', rootDir: 'tmp/uploads', nodeEnv: 'development' })).toThrow(/R2 storage provider is not implemented/);
  });
});
