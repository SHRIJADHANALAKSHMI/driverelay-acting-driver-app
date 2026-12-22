import { describe, expect, it } from 'vitest';
import { formatVehicleOption } from './vehicleSelection';

describe('vehicle selection', () => {
  it('formats a vehicle as a readable dropdown option', () => {
    expect(
      formatVehicleOption({ make: 'TVS', model: 'Raider 125', registrationNumber: 'TN32M2323', year: 2023 }),
    ).toBe('TVS Raider 125 · TN32M2323 · 2023');
  });
});
