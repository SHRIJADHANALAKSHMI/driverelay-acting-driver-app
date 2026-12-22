import { describe, expect, it } from 'vitest';
import { getAuthenticatedRoute } from './navigationState';

describe('post-auth route selection', () => {
  it('auth state selects the driver root route', () => {
    expect(getAuthenticatedRoute(['DRIVER'])).toBe('DriverTabs');
  });

  it('auth state selects the customer root route', () => {
    expect(getAuthenticatedRoute(['CUSTOMER'])).toBe('CustomerTabs');
  });

  it('admin accounts use the driver-compatible mobile root', () => {
    expect(getAuthenticatedRoute(['ADMIN'])).toBe('DriverTabs');
  });
});
