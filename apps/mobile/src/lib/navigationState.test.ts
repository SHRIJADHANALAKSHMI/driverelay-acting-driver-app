import test from 'node:test';
import assert from 'node:assert/strict';
import { getAuthenticatedRoute } from './navigationState';

test('auth state selects the driver root route', () => {
  assert.equal(getAuthenticatedRoute(['DRIVER']), 'DriverTabs');
});

test('auth state selects the customer root route', () => {
  assert.equal(getAuthenticatedRoute(['CUSTOMER']), 'CustomerTabs');
});

test('admin accounts use the driver-compatible mobile root', () => {
  assert.equal(getAuthenticatedRoute(['ADMIN']), 'DriverTabs');
});
