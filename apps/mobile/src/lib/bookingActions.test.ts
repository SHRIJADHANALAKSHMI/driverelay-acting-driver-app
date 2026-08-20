import test from 'node:test';
import assert from 'node:assert/strict';
import { getDriverBookingAction } from './bookingActions';

test('driver arrival starts the inspection-pending step', () => {
  assert.deepEqual(getDriverBookingAction('DRIVER_ARRIVED'), {
    target: 'INSPECTION_PENDING',
    label: 'Start Vehicle Inspection',
  });
});

test('inspection completion moves to handover pending', () => {
  assert.deepEqual(getDriverBookingAction('INSPECTION_COMPLETED'), {
    target: 'HANDOVER_PENDING',
    label: 'Confirm Inspection Complete',
  });
});

test('handover pending allows the handover transition', () => {
  assert.deepEqual(getDriverBookingAction('HANDOVER_PENDING'), {
    target: 'VEHICLE_HANDED_OVER',
    label: 'Confirm Handover Complete',
  });
});
