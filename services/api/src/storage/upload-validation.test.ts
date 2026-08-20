import { describe, expect, it } from 'vitest';
import { validateImageUpload } from './upload-validation.js';

describe('validateImageUpload', () => {
  it('accepts supported image types within the configured limit', () => {
    expect(validateImageUpload('image/jpeg', 100, 1000)).toEqual({ valid: true });
  });

  it('rejects unsupported MIME types and oversized files', () => {
    expect(validateImageUpload('application/pdf', 100, 1000).valid).toBe(false);
    expect(validateImageUpload('image/png', 1001, 1000).valid).toBe(false);
  });
});
