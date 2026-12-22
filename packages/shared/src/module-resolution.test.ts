import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('shared module resolution', () => {
  it('shared relative imports omit runtime .js extensions for Metro', () => {
    const sourceDirectory = dirname(fileURLToPath(import.meta.url));
    const sourceFiles = ['schemas.ts', 'vehicle-catalog.ts'];

    for (const sourceFile of sourceFiles) {
      const source = readFileSync(join(sourceDirectory, sourceFile), 'utf8');
      expect(source).not.toMatch(/from ['"]\.\/enums\.js['"]/u);
    }
  });
});
