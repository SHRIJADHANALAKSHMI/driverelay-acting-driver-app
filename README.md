# DriveRelay 🚗💨

**DriveRelay** is a verified-driver, vehicle delivery and personal driver platform. Vehicle owners
hire on-demand verified drivers to drive their own vehicles, backed by a 13-point AI vehicle
inspection, real-time GPS tracking, an intelligent dispatch engine, and complete AI-assisted
trip reports.

> Hand over the keys. Keep control.

---

## Product overview

| Experience | Web | Mobile (Expo) |
|---|---|---|
| Customer | Dashboard, guided booking flow, vehicles CRUD, live trip tracking, 13-photo guided inspection, AI trip reports, support | Home / Vehicles / Book / Trips / Profile bottom-nav app |
| Driver | Dashboard, persisted availability, dispatch offers, navigation-first trip screen, verification, performance, earnings | Home / Requests / Trip / History / Profile bottom-nav app |
| Admin | Overview, live trips, dispatch console, drivers, users, vehicles, inspections, AI findings, reports, disputes, analytics, settings, support | — |
| Public | Landing, how-it-works, safety, vehicle delivery, personal driver, become-a-driver, contact, FAQ, legal | — |

### Customer journey
Book driver → select vehicle → pickup → destination → schedule → review → *finding driver* →
driver assigned → live tracking → handover inspection → handover → trip → final inspection →
AI analysis → professional trip report.

### Driver journey
Verification → online → dispatch request → accept → navigate to pickup → arrive → inspection →
handover → start trip → live tracking → destination → final inspection → complete → report.

---

## Architecture

Turborepo + pnpm monorepo:

- **`apps/web`** — React 19 + Vite + react-router 7. Responsive dashboard shell (sidebar on
  desktop, sticky header + floating bottom nav on mobile). react-leaflet + OpenStreetMap maps.
- **`apps/mobile`** — Expo SDK 57 / React Native. Customer and driver bottom-nav apps, guided
  camera inspection via `expo-camera`, secure token storage via `expo-secure-store`.
- **`services/api`** — Node/Express + Drizzle ORM + **TiDB** (`@tidbcloud/serverless`).
  JWT auth + RBAC, bookings with a strict state machine, ranked dispatch, socket.io realtime,
  notifications, support tickets, reports, full admin API.
- **`services/ai`** — Python/FastAPI. Image quality validation (OpenCV/Pillow), odometer OCR
  and before/after comparison (Gemini provider via REST), condition aggregation, report assembly.
- **`packages/shared`** — shared Zod schemas, DTOs, enums, design tokens.

Database: **TiDB Cloud** (MySQL-compatible), migrations via Drizzle Kit. Vehicle photos are
metadata-only in TiDB — images go to private object storage (see `docs/`).

---

## Getting started

### Prerequisites
- Node.js 22+, pnpm 9+, Python 3.11+
- A TiDB Cloud cluster (or local MySQL)

### 1. Install
```bash
pnpm install
```

### 2. Environment
Copy the templates and fill in real values (never commit `.env`):

```bash
cp services/api/.env.example   services/api/.env
cp services/ai/.env.example    services/ai/.env
cp apps/web/.env.example       apps/web/.env.local
```

### 3. Migrate the database
```bash
pnpm --filter @driverelay/api db:generate   # if schema changed
pnpm --filter @driverelay/api db:migrate    # apply migrations
```

Seed an admin account (from `services/api/src/db/seed_admin.ts`):
```bash
pnpm --filter @driverelay/api exec tsx src/db/seed_admin.ts
```

Seed demo customer/driver accounts + sample data (vehicles, active/completed trips, a pending
dispatch request, notifications, support tickets — from `services/api/src/db/seed_demo.ts`):
```bash
pnpm --filter @driverelay/api exec tsx src/db/seed_demo.ts
```

Demo credentials:
```text
customer@driverelay.com / CustomerPassword123!
driver@driverelay.com   / DriverPassword123!
```

### 4. Run
```bash
# AI service (FastAPI on :8000)
cd services/ai && uvicorn app.main:app --reload --port 8000

# API (Express on :3001)
pnpm --filter @driverelay/api dev

# Web (Vite on :5173)
pnpm --filter @driverelay/web dev

# Mobile (Expo)
pnpm --filter @driverelay/mobile start
```

### 5. Verify
```bash
pnpm typecheck
pnpm --filter @driverelay/web build
pnpm --filter @driverelay/api build
```

---

## Realtime tracking

Drivers emit `driver_location_update` over an authenticated Socket.io connection; the backend
persists locations to `trip_locations` and broadcasts to the `trip_<bookingId>` room. Customers
subscribe and see a live marker. The driver web app includes a location simulator for testing
without a device.

## AI pipeline

1. **Quality** — resolution, blur (Laplacian variance), lighting checks before a photo is accepted.
2. **Odometer** — dashboard photo → Gemini OCR → raw reading + confidence; the user can correct it.
3. **Comparison** — before/handover/after photos per category → structured findings
   (`NO_SIGNIFICANT_CHANGE`, `EXISTING_DAMAGE`, `POSSIBLE_NEW_DAMAGE`, `INCONCLUSIVE`, `RETAKE_REQUIRED`).
   The model never asserts who caused damage.
4. **Report** — trip summary, distance reconciliation (planned/GPS/odometer), findings, odometer,
   AI confidence, and a legal disclaimer.

The AI service degrades gracefully when no `GEMINI_API_KEY` is configured, so the platform
remains usable in development.

## Repository layout

```text
apps/web        # React web app (customer/driver/admin/public)
apps/mobile     # Expo app (customer + driver mobile)
services/api    # Express + Drizzle + TiDB
services/ai     # FastAPI AI service
packages/shared # Shared schemas/types/tokens
docs/           # refactor-audit.md + architecture notes
infra/          # deployment config
```

## Deployment

- Web → Vercel (env: `VITE_API_URL`, `VITE_SOCKET_URL`)
- API → Render (env per `services/api/.env.example`)
- Database → TiDB Cloud
- AI service → separate FastAPI host (env per `services/ai/.env.example`)
- Mobile → EAS Build for Android + iOS

See `docs/refactor-audit.md` for the full engineering audit and implementation phases.

driver : janesh
pass : 12345678

user : shrija
pass : 12345678

admin@driverelay.com
AdminPassword123!

//to run mobile scan the qr code after running npx expo start . note in another terminal run backend in root
folder pnpm --filter @driverelay/api dev
mobile 
cd apps/mobile
npx expo start


pnpm --filter @driverelay/api dev
npx expo start -c 

npx expo start -c 