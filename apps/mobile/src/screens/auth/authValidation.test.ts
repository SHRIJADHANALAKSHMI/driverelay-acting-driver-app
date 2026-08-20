import { describe, expect, it } from 'vitest';
import { validateLogin, validateRegistration } from './authValidation';

describe('auth validation', () => {
  it('requires a valid email and password for sign in', () => {
    expect(validateLogin('', '')).toEqual({ email: 'Enter a valid email address.', password: 'Enter your password.' });
    expect(validateLogin('person@example.com', 'secret123')).toEqual({});
  });

  it('returns field-level registration errors', () => {
    expect(validateRegistration({ firstName: '', lastName: '', email: 'bad', phone: '', password: 'short' })).toEqual({
      firstName: 'Enter your first name.',
      lastName: 'Enter your last name.',
      email: 'Enter a valid email address.',
      password: 'Use at least 8 characters.',
    });
  });
});
