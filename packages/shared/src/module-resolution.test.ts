import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

test('shared relative imports omit runtime .js extensions for Metro', () => {
  const sourceDirectory = dirname(fileURLToPath(import.meta.url));
  const sourceFiles = ['schemas.ts', 'vehicle-catalog.ts'];

  for (const sourceFile of sourceFiles) {
    const source = readFileSync(join(sourceDirectory, sourceFile), 'utf8');
    assert.doesNotMatch(source, /from ['"]\.\/enums\.js['"]/u, sourceFile);
  }
});
