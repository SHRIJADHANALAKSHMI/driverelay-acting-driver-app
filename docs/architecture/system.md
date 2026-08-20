# DriveRelay — System Architecture

## Overview

DriveRelay uses a service-oriented architecture with clear separation between web frontend, mobile clients, backend API, AI service, database, and a swappable object-storage provider. The current local filesystem provider is development/local-only because this repository has no Render persistent-disk configuration; Cloudflare R2 remains the intended deployment provider once credentials and an adapter are supplied. The current AI image-quality endpoints accept multipart image files directly and do not retrieve API-local storage keys, so local uploads are persisted for inspection metadata but are not yet AI-readable through a shared storage retrieval contract.

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                           │
│                                                             │
│  ┌─────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │   Web   │  │   Android    │  │     iOS      │           │
│  │ (React) │  │ (Expo/RN)   │  │  (Expo/RN)   │           │
│  └────┬────┘  └──────┬───────┘  └──────┬───────┘           │
│       │               │                │                    │
└───────┼───────────────┼────────────────┼────────────────────┘
        │               │                │
        └───────────────┼────────────────┘
                        │ HTTPS + WebSocket
                  ┌─────▼─────┐
                  │ REST API  │
                  │ (Express) │
                  │  Render   │
                  └─────┬─────┘
                        │
          ┌─────────────┼─────────────┐
          │             │             │
    ┌─────▼─────┐ ┌─────▼─────┐ ┌────▼──────┐
    │   TiDB    │ │  AI Svc   │ │ Cloudflare│
    │   Cloud   │ │ (FastAPI) │ │    R2     │
    │  (MySQL)  │ │  (Python) │ │ (S3-compat│
    └───────────┘ └───────────┘ └───────────┘
```

## Key Architecture Decisions

### 1. Monorepo (pnpm + Turborepo)
All application code lives in a single repository for shared types, coordinated builds, and consistent tooling.

### 2. API-First Backend
The Express.js backend is the single source of truth. No client directly accesses the database or AI service.

### 3. TiDB Cloud (MySQL-compatible)
Distributed SQL database with MySQL wire protocol. Chosen for horizontal scalability and managed infrastructure.

### 4. AI Service Isolation
The Python/FastAPI AI service is deployed independently. Backend communicates with AI service over internal HTTP. This allows independent scaling and model swapping.

### 5. Object Storage for Images
Vehicle inspection photos are stored in Cloudflare R2. Database stores metadata only. Access via signed URLs.

### 6. Socket.io for Real-time
WebSocket communication for live trip tracking updates between driver mobile → API → customer web/mobile.

## Data Flow — Complete Trip

```
1. Customer creates booking          → API → TiDB
2. Customer completes inspection     → API → R2 (photos) + TiDB (metadata)
3. AI validates photo quality        → API → AI Service → API → TiDB
4. Dispatch engine scores drivers    → API → TiDB
5. Driver receives request           → API → WebSocket → Mobile
6. Driver accepts                    → Mobile → API → TiDB
7. Driver performs handover inspect  → Mobile → API → R2 + TiDB
8. Trip starts, GPS tracking begins  → Mobile → API → TiDB + WebSocket
9. Customer sees live tracking       → WebSocket → Web/Mobile
10. Driver completes trip            → Mobile → API → TiDB
11. Final inspection photos          → Mobile → API → R2 + TiDB
12. AI compares before/after         → API → AI Service → TiDB
13. AI generates report              → API → AI Service → TiDB
14. Customer receives report         → API → Web/Mobile
```

## Security Boundaries

- Browser/Mobile → API: HTTPS + JWT authentication
- API → TiDB: TLS + credentials
- API → AI Service: Internal API key
- API → R2: IAM credentials, signed URLs for clients
- No direct client → database access
- No direct client → AI service access
- Location data restricted to active trip participants
