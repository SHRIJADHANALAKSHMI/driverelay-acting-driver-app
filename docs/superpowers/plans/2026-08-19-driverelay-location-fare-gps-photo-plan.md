# DriveRelay Location, Fare, GPS, and Photo Storage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace fake route coordinates, fare text, driver GPS, and inspection photo keys with real verified flows and a swappable local storage provider.

**Architecture:** Keep the current Express, Drizzle, Expo, and socket boundaries. Centralize booking pricing, add pure mobile route helpers, use foreground Expo location and authenticated multipart uploads, and isolate persistence behind a `StorageProvider` interface. Local storage is dev/local-only because `render.yaml` and a persistent disk are absent.

**Tech Stack:** TypeScript, Express, multer, Vitest, Expo Location, React Native, react-native-maps, Socket.IO, filesystem storage.

**Spec:** `docs/superpowers/specs/2026-08-19-driverelay-location-fare-gps-photo-design.md`

## Global Constraints

- Never submit typed addresses without resolved coordinates.
- Never trust client-supplied storage filenames or paths.
- Reject non-image uploads and uploads above the configured maximum.
- `STORAGE_PROVIDER=local` is for development/local use only; no R2 adapter is implemented.
- Do not claim physical-device map/GPS verification without a device/dev-client result.
- Preserve unrelated `.token-optimizer/wiki/*` changes.

### Task 1: Centralize booking pricing and add estimate endpoint

**Files:**

- Modify: `services/api/src/bookings/booking.service.ts`
- Modify: `services/api/src/bookings/booking.controller.ts`
- Create: `services/api/src/bookings/booking.service.test.ts` or the repository’s established API test location
- Modify: `docs/api/API.md`

**Interfaces:**

- Produce `BookingService.estimateBooking(data: { pickupLat: number; pickupLng: number; destinationLat: number; destinationLng: number }): Promise<{ distanceKm: number; durationMinutes: number; estimatedPrice: number }>`.
- Produce `GET /api/v1/bookings/estimate?pickupLat=&pickupLng=&destinationLat=&destinationLng=` for authenticated customers.

- [ ] Write a failing test proving estimate output uses settings-based pricing and matches the values used by booking creation.
- [ ] Run the focused API test and confirm it fails because the helper/route does not exist.
- [ ] Extract the existing settings/haversine formula into the service helper and make `createBooking` use it.
- [ ] Add strict numeric coordinate query validation and the authenticated estimate controller route before `/:id`.
- [ ] Run the focused test and API typecheck.

### Task 2: Add mobile route state, address search, presets, and current location

**Files:**

- Create: `apps/mobile/src/lib/routeSelection.ts`
- Create: `apps/mobile/src/lib/routeSelection.test.ts` if the mobile test runner supports it
- Modify: `apps/mobile/src/screens/customer/CustomerScreens.tsx`

**Interfaces:**

- `PlaceSelection = { label: string; lat: number; lng: number }`.
- Helpers validate coordinates, clear coordinates when text changes, and expose the four preset selections.

- [ ] Write failing pure-helper tests for unresolved text, real coordinate selection, preset coordinates, and invalid coordinates.
- [ ] Run them and confirm expected failure.
- [ ] Implement the minimal helpers and preset data.
- [ ] Replace pickup/destination strings in `CustomerBookScreen` with selection state and a 400ms minimum-three-character search effect using `/geo/search`.
- [ ] Add suggestion rows, selection handlers, and “Use current location” using foreground permission, current position, and optional reverse geocoding.
- [ ] Clear coordinate state on manual edits and block route progression/submission until both endpoints resolve.
- [ ] Run mobile typecheck or the closest available Expo/TypeScript check.

### Task 3: Add map confirmation and debounced fare review

**Files:**

- Modify: `apps/mobile/src/screens/customer/CustomerScreens.tsx`
- Modify: `apps/mobile/src/components/TripMapView.tsx` only if a shared native detection helper is necessary

**Interfaces:**

- Route confirmation consumes two `PlaceSelection` values and emits updated coordinates from marker drag events.
- Fare estimate state is `{ loading: boolean; error: string | null; estimate: { distanceKm: number; durationMinutes: number; estimatedPrice: number } | null }`.

- [ ] Write a failing test for debounced estimate requests or extract a timer-testable helper if the mobile runner supports it.
- [ ] Run it and confirm failure.
- [ ] Add native-module detection before requiring `react-native-maps`; render draggable pickup/destination markers when available and a labeled non-map fallback otherwise.
- [ ] Add a roughly 400ms debounced estimate effect keyed by both coordinates, preserving loading and error states and offering retry.
- [ ] Replace `₹350 - ₹450` with the backend estimate and show distance/loading/error presentation.
- [ ] Verify the booking payload uses the final selected/dragged coordinates.
- [ ] Run mobile checks and inspect the diff for fixed-coordinate remnants in the Book flow.

### Task 4: Replace driver GPS simulator with real foreground tracking

**Files:**

- Modify: `apps/mobile/src/screens/main/ActiveTripScreen.tsx`
- Modify: `apps/mobile/app.json` only if verification finds missing permissions
- Create or modify: focused mobile GPS helper test if the existing runner supports it

- [ ] Write a failing test for mapping a location update to the existing socket payload, where practical.
- [ ] Run it and confirm failure.
- [ ] Request/check foreground permission and subscribe with `Location.watchPositionAsync` only for an active trip.
- [ ] Emit `driver_location_update` with real latitude/longitude and cleanup the subscription on trip change/unmount.
- [ ] Remove the default simulator; if retained for development, guard it with an explicit debug flag and visible label.
- [ ] Confirm existing iOS/Android permission declarations and document that physical-device verification remains required.
- [ ] Run mobile typecheck/build checks.

### Task 5: Implement storage provider abstraction and local adapter

**Files:**

- Create: `services/api/src/storage/storage.provider.ts`
- Create: `services/api/src/storage/local-storage.provider.ts`
- Create: `services/api/src/storage/storage.ts`
- Modify: `services/api/src/config/env.ts`
- Modify: `services/api/src/index.ts`
- Modify: `.gitignore`
- Modify: `services/api/.env.example`
- Create: focused storage tests under `services/api/src/storage/`

**Interfaces:**

- `StorageProvider.putObject({ key, contentType, body }): Promise<{ key: string; path: string }>`.
- `createStorageProvider(config): StorageProvider` selects local now and rejects unsupported `r2` until an adapter exists.
- `generateStorageKey(inspectionId, mimeType): string` returns an inspection-scoped UUID plus validated extension.

- [ ] Write failing tests for local path containment, generated extension/key shape, provider selection, and production warning conditions.
- [ ] Run them and confirm failure.
- [ ] Implement the interface and local adapter using an API-managed root outside source control; create directories at write time.
- [ ] Add `STORAGE_PROVIDER`, local root/size settings, and documented future R2 variables to config/env examples.
- [ ] Add startup warning when local is selected outside development and make unsupported `r2` fail clearly rather than silently using local.
- [ ] Add the upload directory to `.gitignore`.
- [ ] Run storage tests and API typecheck.

### Task 6: Add authenticated multipart inspection upload and mobile integration

**Files:**

- Modify: `services/api/src/inspections/inspection.controller.ts`
- Modify: `services/api/src/inspections/inspection.service.ts`
- Modify: `apps/mobile/src/screens/main/InspectionCameraScreen.tsx`
- Modify: `docs/api/API.md`
- Modify: `services/ai` or AI docs only if retrieval inspection finds a concrete required contract change

**Interfaces:**

- `POST /api/v1/inspections/:id/photos/upload` accepts multipart `photo` plus `category`, returns `{ key, path }`.
- Existing `POST /api/v1/inspections/:id/photos` remains the metadata/validation path and receives the returned real key.

- [ ] Write failing API tests for unauthenticated access, missing file, non-image MIME, over-limit image, and successful real-key response.
- [ ] Run them and confirm failure.
- [ ] Add multer memory storage with configured byte limit and explicit MIME allowlist; generate the server-side UUID key and persist through the provider.
- [ ] Return the provider result and keep inspection metadata insertion tied to the authenticated inspector.
- [ ] Change camera capture to send actual `file://` URI multipart data, then submit the returned key through the existing metadata path; remove fabricated-key comments and fallback state.
- [ ] Inspect AI retrieval paths and document any inability to fetch local keys.
- [ ] Run focused upload tests, API typecheck, and mobile checks.

### Task 7: Cleanup, placeholder audit, and full verification

**Files:**

- Delete: `services/api/src/users/users.router.ts`
- Modify: API/mobile docs only for verified findings and limitations

- [ ] Delete the dead router and verify no source import references it.
- [ ] Rerun the requested placeholder scan across `apps/mobile/src` and `services/api/src`.
- [ ] Classify each remaining match as fixed, intentional debug-only behavior, documentation, or unrelated existing stub; fix only in-scope findings.
- [ ] Run API tests, API typecheck/build, mobile checks, and any available repository checks.
- [ ] Review the final diff and verify the acceptance criteria line by line.
- [ ] Report exact changed files, command evidence, native-runtime limitations, local-storage deployment limitation, AI retrieval status, and remaining placeholders.
