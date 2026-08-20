import crypto from 'node:crypto';
import path from 'node:path';
import { LocalStorageProvider } from './local-storage.provider.js';
import type { StorageProvider } from './storage.provider.js';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function imageExtensionForMime(mimeType: string): string | null {
  return MIME_EXTENSIONS[mimeType.toLowerCase()] ?? null;
}

export function generateStorageKey(inspectionId: string, mimeType: string): string {
  const extension = imageExtensionForMime(mimeType);
  if (!extension) throw new Error('Unsupported image MIME type');
  const safeInspectionId = inspectionId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `inspections/${safeInspectionId}/${crypto.randomUUID()}.${extension}`;
}

export interface StorageConfig {
  provider: 'local' | 'r2';
  rootDir: string;
  nodeEnv: string;
}

export function createStorageProvider(config: StorageConfig): StorageProvider {
  if (config.provider === 'r2') {
    throw new Error('R2 storage provider is not implemented; supply credentials and add the R2 adapter before selecting it');
  }
  if (config.provider !== 'local') throw new Error(`Unsupported storage provider: ${config.provider}`);
  if (config.nodeEnv !== 'development') {
    console.warn('WARNING: local filesystem storage is active outside development. This is not suitable for ephemeral or production deployments.');
  }
  return new LocalStorageProvider(path.resolve(config.rootDir));
}

import { config } from '../config/env.js';
export const storageProvider = createStorageProvider({
  provider: config.storage.provider,
  rootDir: config.storage.rootDir,
  nodeEnv: config.nodeEnv,
});
