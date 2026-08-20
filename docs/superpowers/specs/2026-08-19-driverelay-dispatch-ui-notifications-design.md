# DriveRelay Dispatch UI and Notifications Design

**Goal:** Make the mobile customer and driver flows reliable and visible across authentication, vehicle selection, maps, booking transitions, and dispatch alerts.

**Scope:** `apps/mobile`, plus the smallest shared/API changes needed for notification device registration. Existing user changes in the worktree remain untouched.

## Requirements

- Authentication state, not an imperative nested navigation action, selects the customer or driver stack.
- Vehicle selection is an explicit dropdown/list control with a selected value and accessible options.
- Pickup and destination coordinates are rendered in booking review and active-trip views.
- Dispatch offers remain visible in the driver UI after tab changes and produce native notifications when the built runtime supports them.
- Booking controls follow `BOOKING_TRANSITIONS`; the UI must not request `DRIVER_ARRIVED -> VEHICLE_HANDED_OVER`.
- Native map and closed-app push behavior require a rebuilt Expo native client; JavaScript/type checks alone cannot prove them.

## Design

Use the existing `AuthContext` as the root navigator source of truth. Extract pure role-route selection for regression tests. Keep the current modal vehicle list but style and label it as a dropdown-compatible control rather than relying on a hidden/native-only picker. Reuse `TripMapView` in the booking review and keep its route-preview fallback for Expo Go or stale native binaries.

Add a mobile dispatch-alert hook that combines the existing API polling with socket events, loads pending offers when the app becomes active, and schedules a local notification for new offers when `expo-notifications` is available. The persisted `/notifications` feed remains the durable source of truth; no web-only ResQNow Firebase implementation is copied into React Native. Fix the driver handover controls to use inspection and handover states in order.

## Verification

Run focused mobile tests, mobile TypeScript, API/shared tests, and an Expo custom-dev-client smoke check. Report native map and closed-app notification behavior separately if no rebuilt device runtime is available.
