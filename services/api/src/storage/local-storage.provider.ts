import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StorageProvider, PutObjectInput } from './storage.provider.js';

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly rootDir: string) {}

  async putObject(input: PutObjectInput): Promise<{ key: string; path: string }> {
    const root = path.resolve(this.rootDir);
    const destination = path.resolve(root, input.key);
    if (destination !== root && !destination.startsWith(`${root}${path.sep}`)) {
      throw new Error('Storage key escapes the configured storage root');
    }
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, input.body, { flag: 'wx' });
    return { key: input.key, path: destination };
  }
}
