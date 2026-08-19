import { VEHICLE_CATALOG, type VehicleType } from '@driverelay/shared';

export type VehicleCategory = 'two_wheeler' | 'four_wheeler' | 'commercial' | 'others';

const CATEGORY_TO_TYPE: Record<VehicleCategory, VehicleType> = {
  two_wheeler: 'BIKE',
  four_wheeler: 'CAR',
  commercial: 'COMMERCIAL',
  others: 'OTHER',
};

const CATEGORY_TO_CATALOG_KEY: Record<VehicleCategory, VehicleType> = {
  two_wheeler: 'BIKE',
  four_wheeler: 'CAR',
  commercial: 'COMMERCIAL',
  others: 'OTHER',
};

export function getVehicleType(category: VehicleCategory): VehicleType {
  return CATEGORY_TO_TYPE[category];
}

export function getManufacturers(category: VehicleCategory): string[] {
  if (category === 'others') return [];
  return [...VEHICLE_CATALOG[CATEGORY_TO_CATALOG_KEY[category]].manufacturers];
}

export function getModels(category: VehicleCategory, make: string): string[] {
  if (category === 'others') return [];
  const models = VEHICLE_CATALOG[CATEGORY_TO_CATALOG_KEY[category]].sampleModels[make];
  return models ? [...models] : [];
}

export function isCatalogMake(category: VehicleCategory, make: string): boolean {
  return getManufacturers(category).includes(make);
}
