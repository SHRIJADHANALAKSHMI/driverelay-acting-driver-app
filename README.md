# DriveRelay 🚗💨

**DriveRelay** is a verified driver, vehicle delivery, and personal driver platform. It allows vehicle owners to hire on-demand drivers to drive their own vehicles. 

The system leverages a sophisticated 13-point AI Vehicle Inspection system to guarantee vehicle condition at handover, real-time Socket.io GPS tracking for safety, and an intelligent dispatch engine for driver assignment.

---

## Architecture Overview

This project is a Turborepo monorepo encompassing a full production-ready stack:

- **`@driverelay/api`** (Node.js/Express): The core backend handling Auth (JWT), dispatch logic, and WebSocket coordination.
- **`@driverelay/ai`** (Python/FastAPI): A microservice simulating an AI pipeline for validating image quality, extracting odometer OCR data, and cross-comparing vehicle condition.
- **`@driverelay/web`** (React/Vite): The Customer Dashboard and Admin portal.
- **`@driverelay/mobile`** (React Native/Expo): The Driver's mobile application, featuring native camera integration for the AI inspection overlay.
- **`@driverelay/shared`** (TypeScript): Shared Zod schemas, DTOs, and global configuration.
- **Database**: TiDB Serverless, accessed via Drizzle ORM.

---

## Getting Started

### Prerequisites
- Node.js (v20+)
- Python (3.10+)
- pnpm (v9+)
- TiDB Cluster (or local equivalent)

### 1. Installation

Install all dependencies across the monorepo:
```bash
pnpm install
```

### 2. Environment Configuration

You will need to configure environment variables for the API and AI services.

**API (`services/api/.env`)**:
```env
PORT=3001
NODE_ENV=development
TIDB_HOST=your-tidb-host
TIDB_PORT=4000
TIDB_USER=your-tidb-user
TIDB_PASSWORD=your-tidb-password
TIDB_DATABASE=driverelay
JWT_SECRET=super_secret_jwt_key
CORS_ORIGIN=http://localhost:5173
AI_SERVICE_URL=http://127.0.0.1:8000
```

**AI (`services/ai/.env`)**:
```env
PORT=8000
API_SECRET_KEY=internal_microservice_key
```

### 3. Database Migration

Push the Drizzle ORM schema to your TiDB cluster:
```bash
pnpm --filter @driverelay/api db:push
```

### 4. Running the Platforms

You can run the entire system concurrently from the root directory using Turborepo (`pnpm dev`), or you can run each platform individually if you need to debug or isolate a service.

#### Database (TiDB / MySQL)
- **Requirements**: A TiDB Serverless cluster (or local MySQL instance) configured in `services/api/.env`.
- **How to Run (Migrations)**:
  ```bash
  pnpm --filter @driverelay/api db:push
  ```

#### AI Microservice (FastAPI)
- **Requirements**: Python 3.10+.
- **How to Run**:
  ```bash
  cd services/ai
  uvicorn app.main:app --reload --port 8000
  ```
- **Access**: Service will listen at `http://localhost:8000`.

#### Backend API (Node.js / Express)
- **Requirements**: Node.js 20+ and `pnpm install` completed in the root. TiDB must be reachable.
- **How to Run**:
  ```bash
  pnpm --filter @driverelay/api dev
  ```
- **Access**: Service will listen at `http://localhost:3001`.

#### Web Application (React / Vite)
- **Requirements**: Node.js 20+ and `pnpm install`.
- **How to Run**:
  ```bash
  pnpm --filter @driverelay/web dev
  ```
- **Access**: Web Dashboard will open at `http://localhost:5173`.

#### Mobile Application (Expo / React Native)
- **Requirements**: The Expo Go app installed on your iOS/Android device (or an Android/iOS emulator installed on your PC).
- **How to Run**:
  ```bash
  pnpm --filter @driverelay/mobile start
  ```
- **Access**: Scan the QR code that appears in the terminal with the Expo Go app on your phone. Alternatively, press `a` in the terminal to launch the Android emulator, or `i` for the iOS simulator.

---

## Core Workflows

### The 13-Point AI Inspection
When a driver arrives at the customer's vehicle, they are required to complete a 13-point photographic inspection.
1. The driver opens the Native Camera in the Expo app.
2. An overlay guides them to take photos of 13 specific angles (Front, Left, Dashboard, Tyres, etc.).
3. The photo is uploaded to the Node.js API, which forwards it to the Python FastAPI microservice.
4. The AI microservice analyzes the image for blur, glare, and resolution, rejecting it if it fails quality checks.
5. Once all 13 points are approved, the trip is authorized to begin.

### Live Telemetry Tracking
While a trip is active, the driver's mobile device acts as a telemetry beacon.
1. The Expo app establishes an authenticated Socket.io connection with the backend.
2. It emits `driver_location_update` events periodically.
3. The Customer Web App subscribes to the `trip_<bookingId>` room.
4. The customer sees a Live Telemetry HUD updating with real-time latitude, longitude, and speed.

---

## System Scripts

- `pnpm build`: Compiles all TypeScript packages.
- `pnpm lint`: Lints the codebase.
- `pnpm test`: Runs Vitest across the packages.
- `pnpm typecheck`: Validates TypeScript typings without emitting.

---
Built by Antigravity IDE.
admin : admin@driverelay.com
passs : AdminPassword123!