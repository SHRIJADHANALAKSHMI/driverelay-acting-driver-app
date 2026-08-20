# DriveRelay Location, Fare, GPS, and Photo Storage Design

**Status:** Approved 2026-08-19

## Goal

Make customer route selection, fare estimation, device location tracking, and inspection photo upload real and traceable while preserving the existing API/mobile boundaries.

## Current-state findings

- `CustomerBookScreen` currently accepts plain text and submits fixed Chennai coordinates.
- `/api/v1/geo/search` already exists and is authenticated, but mobile does not call it.
- Booking creation already calculates haversine distance and settings-based pricing.
- `TripMapView` is display-only and has a native-module fallback; it is not a picker.
- `expo-location` and `expo-task-manager` are installed but unused.
- Driver active-trip GPS is a simulator interval.
- Inspection camera capture sends a fabricated storage key; no storage provider is implemented.
- Architecture docs mention Cloudflare R2, but no R2 client or usable storage credentials/configuration exist.
- `render.yaml` is absent. There is no repository evidence of a Render persistent disk, so local filesystem storage must be treated as dev/local-only and must not be enabled on an ephemeral deployment.
- `services/api/src/users/users.router.ts` is dead and unmounted; `user.controller.ts` is the mounted implementation.
- Existing unrelated changes in `.token-optimizer/wiki/*` must be preserved.

## Architecture

### Route and map confirmation

The mobile booking form stores each endpoint as `{ label, lat, lng }`. Editing a label clears its coordinates, preventing typed-but-unresolved addresses from reaching booking submission. A debounced authenticated search calls `/geo/search` for queries of at least three characters. Presets carry fixed coordinates for the known Chennai landmarks.

After both endpoints resolve, the route confirmation renders a draggable native map only when `NativeModules.RNMapsAirModule` is available and `react-native-maps` can be required. The fallback displays the selected labels and exact coordinates with a clear “map unavailable in this build” message. Dragging updates coordinates while retaining the last searched label.

### Fare estimate

`BookingService` will expose one pricing helper that loads settings and returns distance, duration, and estimated price. Booking creation and a new authenticated `GET /api/v1/bookings/estimate` endpoint will use that helper. The mobile review step will refetch through a roughly 400ms debounce when coordinates change, preserve loading state while the request is pending, and show an actionable error state if it fails.

### GPS

The driver active-trip screen will use `Location.watchPositionAsync` as the production-default foreground source while an active booking exists. Updates will set the displayed driver location and emit the existing `driver_location_update` socket event. Any simulator remains only behind a clearly labeled development flag and is never the default. The existing app configuration already declares foreground/background permissions; background task wiring is out of scope unless verification shows the product requires minimized-app tracking.

### Storage provider

The API will define a provider interface with a local filesystem implementation:

```ts
interface StorageProvider {
  putObject(input: { key: string; contentType: string; body: Buffer }): Promise<{ key: string; path: string }>;
}
```

`STORAGE_PROVIDER=local|r2` selects the provider, defaulting to `local` only for development/local use. The R2 adapter is intentionally not implemented until credentials are available. When local storage is active and `NODE_ENV !== development`, startup emits an unmistakable warning that local storage is not suitable for production. Because `render.yaml` and a persistent disk are absent, deployed environments must not use the local adapter.

The upload endpoint accepts authenticated multipart data, validates image MIME type and a bounded maximum size before writing, and generates the key server-side from a UUID plus a validated extension. Client filenames are never used in filesystem paths. The local adapter writes beneath an API-managed ignored directory. The response returns the real generated key/path, and the existing inspection metadata endpoint stores that returned key.

The API environment example will document `STORAGE_PROVIDER`, local root/limit settings as applicable, and future R2 variables: bucket, account ID, access key, and secret. The AI service will be checked for key retrieval support; inability to retrieve local files will be documented as a remaining integration gap.

## Error handling and security

- Address search failures produce an empty suggestion state and do not invent coordinates.
- Booking progression and submission reject missing or invalid coordinate pairs.
- Fare estimate failures retain the review screen and show a retryable error rather than a static fare.
- Location permission denial leaves the user able to search manually.
- Uploads reject non-image MIME types and files above the configured maximum with a 4xx response.
- Uploaded keys are generated server-side and constrained to the inspection namespace; no client path can influence storage location.
- Local storage directories are ignored and created at runtime only.

## Testing and verification

- API unit tests cover fare-estimate parity with booking pricing, coordinate validation, storage provider selection, UUID/extension key generation, MIME/size rejection, and local path containment.
- Mobile tests cover pure route state/search/preset/estimate debounce helpers where the existing TypeScript test setup permits.
- API typecheck/build and tests will run fresh.
- Mobile TypeScript/Expo checks will run using available scripts.
- Placeholder scans will be rerun across `apps/mobile/src` and `services/api/src`.
- Native map and physical-device GPS behavior cannot be claimed from static checks alone; the final report will distinguish verified code paths from unavailable device/runtime evidence.

## Explicit limits

- No R2 adapter is built or claimed tested.
- No Render persistent disk is configured; local storage is not a production deployment solution.
- AI retrieval of local uploaded files may remain blocked if the AI service only accepts direct multipart files or has no shared filesystem/access URL.
- Foreground GPS is implemented; background tracking is not added without evidence that minimized-app tracking is required.
