# DriveRelay Runtime Verification Record — Milestone 2

Date: 2026-12-22
Scope: live verification of the API service against TiDB Cloud (serverless) and the
FastAPI AI service, including realtime socket.io dispatch flows. Replaces the
"no live database" limitation previously recorded in `docs/refactor-audit.md`.

## Database

- TiDB Cloud serverless cluster reached over HTTPS via `@tidbcloud/serverless`
  (the runtime driver). `drizzle-kit migrate` cannot be used against this tier:
  it opens raw MySQL TCP on port 4000, which the serverless gateway does not
  expose (`ETIMEDOUT`).
- Applied schema through `services/api/scripts/migrate-serverless.ts`
  (npm script `db:migrate:serverless`). The runner:
  - applies journaled migrations `0000_noisy_kat_farrell` and
    `0001_blushing_victor_mancha`,
  - applies the previously unjournaled `0002_push_tokens.sql` (the
    `/notifications/push-token` endpoint writes to this table),
  - creates `platform_settings` (dispatch/pricing settings source),
  - tracks applied tags in `__applied_migrations` and tolerates
    duplicate-object errors, so it is rerunnable,
  - strips `DEFAULT ('[]')` / `DEFAULT '[]'` JSON literal defaults, which TiDB
    rejects on JSON columns. Drizzle supplies those values on insert.
- Result: 28 tables present. Admin + demo seeds ran idempotently
  (`seed:admin`, `seed:demo`). Existing seeded accounts were reused.

## End-to-end HTTP flow (verified live)

Sequence: customer login → vehicle list → booking creation → automatic
dispatch trigger → driver login → pending dispatch offers → offer accept →
booking `DRIVER_ASSIGNED` → driver active trip → driver notification feed →
customer active booking → admin overview / dispatch console.

Evidence highlights:

- Booking creation computes distance and price from coordinates and platform
  settings (haversine + settings rate), returning `estimatedPrice` 150 and
  `plannedDistanceKm` ≈ 1–1.9 for the smoke routes. The audit's old
  "hardcoded 15.5 km / hardcoded price" limitation no longer exists.
- Dispatch creates candidate offers for the top available verified drivers
  (two rows per booking with the current settings), creates
  `DISPATCH_OFFER` notifications for each candidate driver, and flips the
  booking to `SEARCHING_DRIVER`.
- Accepting an offer sets the booking to `DRIVER_ASSIGNED`, assigns the
  driver, marks the driver unavailable, and cancels sibling pending offers
  for the same booking (verified in `dispatch_requests`: accepted row plus
  `CANCELLED` sibling rows).
- The customer receives a `DRIVER_ASSIGNED` notification.
- Admin overview returns live aggregate counts; admin dispatch console lists
  dispatch rows.

Reproducible scripts (require the API running on `localhost:3001`):

- `pnpm --filter @driverelay/web smoke:socket` — connects as a driver over
  socket.io, creates a booking, asserts the `dispatch:offer` realtime push
  arrives with the dispatch id, and asserts the `location_updated` relay.
- `pnpm --filter @driverelay/web smoke:accept` — accepts a pending dispatch,
  asserts the `trip_updated` broadcast, driver active trip, admin booking
  status `DRIVER_ASSIGNED`, and same-booking offer clearance.

## Realtime fixes made during this milestone

1. **Socket JWT claim mismatch (root cause of dead per-user notifications).**
   Access tokens sign `{ id, email, roles }`, but the socket middleware read
   `decoded.userId`, so `socket.user.id` was undefined, per-user rooms were
   never joined, and every `emitUserNotification` call silently dropped.
   `services/api/src/socket.ts` now resolves `decoded.id ?? decoded.userId`.
   Before the fix the smoke socket received `location_updated` (trip room)
   but no `dispatch:offer`; after the fix both arrive.
2. **Notification event names.** `emitUserNotification` previously emitted
   every notification as `dispatch:offer`. Dispatch offers now emit
   `dispatch:offer` (the event the mobile alert hook listens for); all other
   notifications emit `notification:new`.
3. **`trip_updated` was never emitted.** Mobile `ActiveTripScreen` listens for
   it. `emitTripUpdate` was added and is called after booking state
   transitions (`booking.service.ts`) and after dispatch acceptance
   (`dispatch.service.ts`). Verified live during the accept smoke.

## AI service

- Booted with `python -m uvicorn main:app --port 8000` from
  `services/ai/app` after installing `pydantic-settings`, `python-multipart`,
  `pillow`, `numpy`, `httpx` into the user site (OpenCV absent; the quality
  endpoint uses its Pillow fallback and works).
- Verified live: `/health`, `/ai/image-quality` (returned LOW_RESOLUTION
  with resolution metadata for a 1×1 test PNG), `/ai/vehicle-condition`
  aggregation, and `/ai/report` assembly.
- API→AI integration confirmed in code: inspection upload validation posts to
  `${AI_SERVICE_URL}/ai/image-quality`, and report generation queues a
  fire-and-forget POST to `/ai/report`.
- Still gated: `/ai/odometer` and `/ai/compare` require a Gemini provider,
  which requires `services/ai/.env` with `AI_GEMINI_API_KEY`. That file does
  not exist in this workspace yet.

## Gaps observed during live verification (input for dispatch hardening)

These behaviors are recorded as-is; none were changed in this milestone
beyond the realtime fixes above.

1. **Busy drivers can accept additional offers.** A driver holding an
   assigned booking and marked unavailable can still accept another pending
   offer; `acceptDispatch` lacks an active-booking conflict guard. Observed
   live when the e2e driver accepted a second booking.
2. **No offer-timeout cascade.** `dispatch_requests.timeout_at` is written and
   a `TIMEOUT` status exists in the enum/schema, but nothing expires pending
   offers or cascades to the next ranked driver; bookings can sit in
   `SEARCHING_DRIVER` indefinitely.
3. **No admin escalation when no driver is eligible.** `triggerDispatch`
   returns `false` silently when no verified available driver exists; the
   booking stays `SEARCHING_DRIVER` with no notification or admin flag.
4. **Candidate distance defaults to 50 km** when a driver has no coordinates,
   which weakens the distance ranking factor.
5. **Driver GPS stream is not persisted.** `driver_location_update` relays to
   the trip room but does not write `trip_locations` (acknowledged by an
   in-code comment).
6. **`db:migrate` remains unusable for this cluster tier.** Use
   `db:migrate:serverless`; journal-based `drizzle-kit migrate` would also
   skip the unjournaled `0002_push_tokens.sql`.

## Environment state after this run

- `services/api/.env` present with TiDB/JWT/AI/R2/Google keys (values not
  inspected beyond presence/placeholder checks).
- `services/ai/.env` and `apps/web/.env.local` still missing; the AI provider
  legs and web client runtime remain gated on them.
