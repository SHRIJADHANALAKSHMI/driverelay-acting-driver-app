import test from 'node:test';
import assert from 'node:assert/strict';
import { getManufacturers, getModels, getVehicleType, isCatalogMake } from './vehicleCatalog';

test('maps the four UI categories to backend vehicle types', () => {
  assert.equal(getVehicleType('two_wheeler'), 'BIKE');
  assert.equal(getVehicleType('four_wheeler'), 'CAR');
  assert.equal(getVehicleType('commercial'), 'COMMERCIAL');
  assert.equal(getVehicleType('others'), 'OTHER');
});

test('returns category-filtered manufacturers', () => {
  const twoWheelers = getManufacturers('two_wheeler');
  const fourWheelers = getManufacturers('four_wheeler');

  assert.ok(twoWheelers.includes('Royal Enfield'));
  assert.ok(!twoWheelers.includes('Maruti Suzuki'));
  assert.ok(fourWheelers.includes('Maruti Suzuki'));
  assert.ok(!fourWheelers.includes('Royal Enfield'));
  assert.deepEqual(getManufacturers('others'), []);
});

test('returns models for a curated make and no models for custom makes', () => {
  assert.ok(getModels('two_wheeler', 'Royal Enfield').includes('Hunter 350'));
  assert.ok(getModels('four_wheeler', 'BMW India').includes('X1'));
  assert.ok(getModels('commercial', 'Force Motors').includes('Force Traveller'));
  assert.equal(isCatalogMake('two_wheeler', 'Royal Enfield'), true);
  assert.equal(isCatalogMake('two_wheeler', 'Custom Brand'), false);
  assert.deepEqual(getModels('two_wheeler', 'Custom Brand'), []);
  assert.deepEqual(getModels('others', 'Anything'), []);
});
