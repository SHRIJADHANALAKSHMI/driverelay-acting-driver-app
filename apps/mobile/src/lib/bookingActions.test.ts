import { describe, expect, it } from 'vitest';
import { getDriverBookingAction } from './bookingActions';

describe('driver booking actions', () => {
  it('driver arrival starts the inspection-pending step', () => {
    expect(getDriverBookingAction('DRIVER_ARRIVED')).toEqual({
      target: 'INSPECTION_PENDING',
      label: 'Start Vehicle Inspection',
    });
  });

  it('inspection completion moves to handover pending', () => {
    expect(getDriverBookingAction('INSPECTION_COMPLETED')).toEqual({
      target: 'HANDOVER_PENDING',
      label: 'Confirm Inspection Complete',
    });
  });

  it('handover pending allows the handover transition', () => {
    expect(getDriverBookingAction('HANDOVER_PENDING')).toEqual({
      target: 'VEHICLE_HANDED_OVER',
      label: 'Confirm Handover Complete',
    });
  });
});
