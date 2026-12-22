import { describe, expect, it } from 'vitest';
import { getManufacturers, getModels, getVehicleType, isCatalogMake } from './vehicleCatalog';

describe('vehicle catalog mapping', () => {
  it('maps the four UI categories to backend vehicle types', () => {
    expect(getVehicleType('two_wheeler')).toBe('BIKE');
    expect(getVehicleType('four_wheeler')).toBe('CAR');
    expect(getVehicleType('commercial')).toBe('COMMERCIAL');
    expect(getVehicleType('others')).toBe('OTHER');
  });

  it('returns category-filtered manufacturers', () => {
    const twoWheelers = getManufacturers('two_wheeler');
    const fourWheelers = getManufacturers('four_wheeler');

    expect(twoWheelers).toContain('Royal Enfield');
    expect(twoWheelers).not.toContain('Maruti Suzuki');
    expect(fourWheelers).toContain('Maruti Suzuki');
    expect(fourWheelers).not.toContain('Royal Enfield');
    expect(getManufacturers('others')).toEqual([]);
  });

  it('returns models for a curated make and no models for custom makes', () => {
    expect(getModels('two_wheeler', 'Royal Enfield')).toContain('Hunter 350');
    expect(getModels('four_wheeler', 'BMW India')).toContain('X1');
    expect(getModels('commercial', 'Force Motors')).toContain('Force Traveller');
    expect(isCatalogMake('two_wheeler', 'Royal Enfield')).toBe(true);
    expect(isCatalogMake('two_wheeler', 'Custom Brand')).toBe(false);
    expect(getModels('two_wheeler', 'Custom Brand')).toEqual([]);
    expect(getModels('others', 'Anything')).toEqual([]);
  });
});
