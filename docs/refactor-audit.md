# DriveRelay — Repository Refactor Audit (Phase 1)

Date: 2026-08-13
Scope: `D:\DriveRelay` (primary), ResQNow frontend + backend (reference)

---

## 1. DriveRelay placeholder pages

The following web pages render only a title and _"This page is currently under construction."_
They must be replaced with real implementations:

| Page                     | Route                  | Current state      |
| ------------------------ | ---------------------- | ------------------ |
| `CustomerBookPage`       | `/dashboard/book`      | 8-line placeholder |
| `CustomerVehiclesPage`   | `/dashboard/vehicles`  | 8-line placeholder |
| `CustomerTripPage`       | `/dashboard/trip`      | 8-line placeholder |
| `CustomerBookingsPage`   | `/dashboard/bookings`  | 8-line placeholder |
| `CustomerReportsPage`    | `/dashboard/reports`   | 8-line placeholder |
| `CustomerProfilePage`    | `/dashboard/profile`   | 8-line placeholder |
| `CustomerSupportPage`    | `/dashboard/support`   | 8-line placeholder |
| `DriverAvailabilityPage` | `/driver/availability` | 8-line placeholder |
| `DriverRequestsPage`     | `/driver/requests`     | 8-line placeholder |
| `DriverTripPage`         | `/driver/trip`         | 8-line placeholder |
| `DriverVerificationPage` | `/driver/verification` | 8-line placeholder |
| `DriverPerformancePage`  | `/driver/performance`  | 8-line placeholder |
| `DriverSupportPage`      | `/driver/support`      | 8-line placeholder |

Working pages that need improvement: `CustomerHomePage`, `DriverHomePage` (local-only
availability toggle, mocked upload), `AdminOverviewPage` (hardcoded zero stats), `HowItWorksPage`.

## 2. Broken / incomplete routes

- **Admin:** only `/admin` renders. All of `/admin/live-trips`, `/dispatch`, `/drivers`,
  `/users`, `/vehicles`, `/inspections`, `/ai-findings`, `/reports`, `/disputes`,
  `/analytics`, `/settings` are wired in the sidebar but **do not exist** in `App.tsx`.
- **Public:** `/safety`, `/vehicle-delivery`, `/personal-driver`, `/about`, `/become-a-driver`,
  `/contact`, `/faq`, `/privacy`, `/terms` are linked from the footer but have no routes.
- **Driver:** `/driver/history` and `/driver/earnings` are in the sidebar but not routed.
- **Customer:** `/dashboard/notifications` is in the sidebar but not routed.
- **Backend:** `admin.router.ts`, `trips.router.ts`, `users.router.ts` return 501
  `NOT_IMPLEMENTED` for every endpoint. They are not even mounted in `index.ts`.
- **Backend:** no notifications, support-ticket, report, availability-toggle, or
  booking-transition endpoints exist.

## 3. Mobile submodule problem (RESOLVED)

`apps/mobile` was previously an orphaned git submodule (mode 160000 gitlink with no `.gitmodules`).
It has now been resolved via **Option A**: the submodule was de-submoduled and fully absorbed
directly into the monorepo as a normal directory (`040000 tree`). A fresh git clone now contains
the full, complete mobile source code.

The mobile application now includes complete navigation stacks for both customer and driver personas:

- **Customer Stack**: Home, 4-step Vehicle Management wizard, 3-step Booking creation, Trips & Live Tracking with interactive Map, AI Vehicle Inspection, Profile, 24/7 Support Desk, and Notifications.
- **Driver Stack**: Home with Availability toggle & performance stats, Dispatch Requests (Accept/Decline), Active Trip state stepper with Map & GPS tracking, Inspection flow, Completed History & Earnings, Verification, and Emergency Helpline.
- **Shared Infrastructure**: SecureStore token persistence with automatic token headers, dynamic host IP resolution (`Constants.expoConfig?.hostUri`) for physical devices on Wi-Fi, and real-time Socket.io location streaming.

## 4. ResQNow frontend components worth reusing

Reference: `D:\ResQNow all files\resqnow production code\resqnowfrontend`

| ResQNow component                          | DriveRelay adaptation            | Notes                                                                                                                                 |
| ------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `AppLayout.tsx`                            | `DashboardLayout` + mobile shell | Mobile app shell concept: sticky header, bottom nav, `pb` for nav clearance                                                           |
| `MobileAppHeader.tsx`                      | `MobileHeader`                   | Back button on nested flows, logo, contextual actions. **Drop SOS button**                                                            |
| `MobileBottomNav.tsx`                      | `BottomNav`                      | Floating pill nav; use DriveRelay route sets (customer: Home/Vehicles/Book/Trips/Profile; driver: Home/Requests/Trip/History/Profile) |
| `FindingTechnician.tsx`                    | `FindingDriver`                  | "Finding driver" radar animation; replace roadside language with dispatch language                                                    |
| `Map.tsx` (react-leaflet)                  | `TripMap`                        | react-leaflet + OSM tiles; markers for pickup/destination/driver; route polyline                                                      |
| `ServiceRequest.tsx` + `service-request/*` | `BookingFlow`                    | Step-based guided flow pattern (progress stepper, step transitions)                                                                   |
| `technician/TechnicianHeader.tsx`          | `DriverHeader`                   | Driver portal header pattern                                                                                                          |
| `technician/TechnicianBottomNav.tsx`       | `DriverBottomNav`                | Driver portal bottom nav                                                                                                              |
| `technician/TechnicianLayout.tsx`          | Driver shell                     |                                                                                                                                       |
| `technician/dashboard/*`                   | `DriverDashboard`                | Earnings/rating/stats layout                                                                                                          |

The DriveRelay web app already has a solid design-token CSS foundation
(`apps/web/src/styles/index.css`) matching the required color system (white dominant,
`#0F766E` accent, `#111827` text) — keep and extend it.

## 5. ResQNow backend modules worth reusing

Reference: `D:\ResQNow all files\resqnow production code\resqnowbackend`

| Module                                  | Pattern to extract                       | Adaptation                                                           |
| --------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------- |
| `middleware/auth.js`                    | token verification + role guards         | Already re-implemented in `services/api/src/auth/auth.middleware.ts` |
| `controllers/notificationController.js` | notification creation/list/read patterns | New `notifications` module for DriveRelay                            |
| `controllers/analyticsController.js`    | aggregation queries                      | New admin analytics endpoints                                        |
| `controllers/adminController.js`        | admin list/verify flows                  | Driver verification approve/reject                                   |
| `repositories/marketplaceRepository.js` | driver ranking queries                   | Dispatch candidate scoring                                           |

Do **not** copy: roadside-assistance business rules, technician domain, ResQNow pricing,
ResQNow branding.

## 6. Domain translation required

| ResQNow term               | DriveRelay term          |
| -------------------------- | ------------------------ |
| Technician                 | Driver                   |
| Service Request            | Driver Booking / Booking |
| Service Category           | Trip Type                |
| Technician Assignment      | Intelligent Dispatch     |
| Job Completion             | Trip Completion          |
| Technician Location        | Driver Location          |
| Service Report             | Vehicle & Trip Report    |
| Roadside / Emergency / SOS | — (remove entirely)      |
| My Garage                  | My Vehicles              |
| Marketplace                | Dispatch queue           |

## 7. Dependency conflicts

- Web uses `lucide-react@^1.31.0` (very old; current is 0.4xx). API-compatible for the icons
  used; pin is fine, but audit icon names used in new code against this version.
- Web has **no map dependency**. Add `leaflet` + `react-leaflet` (matching ResQNow reference;
  OSM tiles require no API key). React 19 needs `react-leaflet@^5`.
- `axios@^1.19.0` everywhere — consistent.
- API uses both `bcrypt` and `bcryptjs` — consolidate on one (`bcryptjs` for portability).
- Mobile has its own `package-lock.json` (npm) inside a pnpm workspace — keep isolated
  (Expo requires its own resolution); document that mobile installs with `npm install`.

## 8. Database migration implications

- Drizzle + `@tidbcloud/serverless` driver + MySQL-compatible schema — correct for TiDB.
- Schema (`services/api/src/db/schema.ts`, 577 lines) already covers the full data model:
  users, roles, drivers, driver_verifications, vehicles, vehicle_photos, bookings,
  booking_events, dispatch_requests, trips, trip_locations, trip_events, route_snapshots,
  inspections, inspection_items, inspection_photos, ai_analysis_results, odometer_readings,
  vehicle_condition_findings, reports, notifications, support_tickets, audit_logs.
- `drizzle/meta` exists → use `pnpm --filter @driverelay/api db:generate` /
  `db:migrate` for all future changes. **Never** hand-create tables.
- `booking.service.ts` previously hardcoded `plannedDistanceKm = 15.5` and price —
  resolved: distance is computed from coordinates (haversine fallback) and priced
  from platform settings; verified live in the Milestone 2 runtime record
  (`docs/architecture/runtime-verification.md`).
- No object-storage layer exists; vehicle/inspection photos need metadata in TiDB +
  private object storage with signed URLs (documented in Phase 10 env template).

## 9. UI/UX migration plan

1. Keep the existing CSS design-token system (matches DriveRelay brand spec).
2. Add mobile app-shell CSS: sticky `MobileHeader`, floating `BottomNav`, safe-area padding,
   `pb` content clearance, 44px touch targets.
3. Make `DashboardLayout` responsive: sidebar (≥1024px desktop) → mobile shell (header +
   bottom nav) below.
4. Rebuild customer pages in ResQNow mobile information density (cards, sections, bottom
   sheets feel) while keeping desktop dashboard layout.
5. Rebuild driver pages using the technician-dashboard structure (status toggle, request
   cards, active trip map-first).
6. Build the 12 admin pages with a professional operations table/map layout (sidebar stays
   for admin on desktop; simple top bar on mobile).
7. Guided booking flow with progress stepper; guided 13-photo inspection with camera UI;
   odometer confirm screen; report page as a professional inspection document.
8. Live tracking via react-leaflet map + socket.io (`location_updated` already broadcast).

## 10. Exact implementation order

1. **Phase 1** — this audit. ✅
2. **Phase 2** — mobile shell components + responsive `DashboardLayout` + CSS additions.
3. **Phase 3** — backend endpoints the UI needs (availability toggle, booking transitions,
   notifications, support, reports, users/me, admin, trips) — implement before pages so
   pages are real, not mocked.
4. **Phase 4** — customer pages (home, book, vehicles, trip, bookings, reports, profile, support).
5. **Phase 5** — driver pages (home, availability, requests, trip, verification, performance, support).
6. **Phase 6** — admin pages (12 routes).
7. **Phase 7** — mobile app: bottom nav, driver flow, auth persistence; typecheck.
8. **Phase 8** — AI service wiring (quality → odometer → compare → report) with graceful
   fallback when no `GEMINI_API_KEY` is set.
9. **Phase 9** — verification: `pnpm typecheck`, `pnpm build`, run web dev server, visual
   inspection at multiple widths, fix layout issues, run tests.

## Known constraints

- ~~No TiDB credentials / no live database~~ Resolved for runtime verification:
  see `docs/architecture/runtime-verification.md` (schema applied over the
  serverless driver, seeds run, full dispatch flow smoke-tested live). Note
  that `drizzle-kit migrate` (raw TCP 4000) cannot reach a serverless cluster;
  use `pnpm --filter @driverelay/api db:migrate:serverless`.
- No Android SDK/iOS toolchain → mobile verified by TypeScript + Expo config validity.
- No `GEMINI_API_KEY` (`services/ai/.env`) → AI provider endpoints (odometer OCR,
  photo comparison) remain unverified at runtime; quality/condition/report endpoints
  are verified live.
