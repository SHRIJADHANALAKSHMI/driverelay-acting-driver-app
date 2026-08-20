import test from 'node:test';
import assert from 'node:assert/strict';
import { formatVehicleOption } from './vehicleSelection';

test('formats a vehicle as a readable dropdown option', () => {
  assert.equal(
    formatVehicleOption({ make: 'TVS', model: 'Raider 125', registrationNumber: 'TN32M2323', year: 2023 }),
    'TVS Raider 125 · TN32M2323 · 2023',
  );
});
