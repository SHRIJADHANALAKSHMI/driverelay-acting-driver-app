export interface DriverBookingAction {
  target: string;
  label: string;
}

export function getDriverBookingAction(status: string): DriverBookingAction | null {
  switch (status) {
    case 'DRIVER_ARRIVED':
      return { target: 'INSPECTION_PENDING', label: 'Start Vehicle Inspection' };
    case 'INSPECTION_COMPLETED':
      return { target: 'HANDOVER_PENDING', label: 'Confirm Inspection Complete' };
    case 'HANDOVER_PENDING':
      return { target: 'VEHICLE_HANDED_OVER', label: 'Confirm Handover Complete' };
    default:
      return null;
  }
}
