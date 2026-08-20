export interface VehicleSelectionOption {
  make?: string;
  model?: string;
  registrationNumber?: string;
  year?: number | string;
}

export function formatVehicleOption(vehicle: VehicleSelectionOption): string {
  return [
    [vehicle.make, vehicle.model].filter(Boolean).join(' '),
    vehicle.registrationNumber,
    vehicle.year,
  ].filter(Boolean).join(' · ');
}
