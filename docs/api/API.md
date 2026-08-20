# DriveRelay — API Contract

## Base URL
- Development: `http://localhost:3001/api/v1`
- Production: `https://driverelay-api.onrender.com/api/v1`

## Authentication
All authenticated endpoints require: `Authorization: Bearer <jwt_token>`

---

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Service health |
| GET | `/health/live` | No | Liveness probe |
| GET | `/health/ready` | No | Readiness probe |

---

## Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | No | Register new user |
| POST | `/api/v1/auth/login` | No | Login with email/password |
| POST | `/api/v1/auth/refresh` | No | Refresh access token |
| POST | `/api/v1/auth/logout` | Yes | Logout (invalidate token) |

---

## Users

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/users/me` | Yes | Get current user profile |
| PATCH | `/api/v1/users/me` | Yes | Update profile |

---

## Vehicles

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/vehicles` | Customer | List user's vehicles |
| POST | `/api/v1/vehicles` | Customer | Add a vehicle |
| GET | `/api/v1/vehicles/:id` | Customer | Get vehicle details |
| PATCH | `/api/v1/vehicles/:id` | Customer | Update vehicle |
| DELETE | `/api/v1/vehicles/:id` | Customer | Remove vehicle |

---

## Drivers

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/drivers/me` | Driver | Get driver profile |
| PATCH | `/api/v1/drivers/availability` | Driver | Toggle availability |
| POST | `/api/v1/drivers/verification` | Driver | Submit verification documents |

---

## Bookings

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/bookings` | Customer | Create booking |
| GET | `/api/v1/bookings/estimate?pickupLat=&pickupLng=&destinationLat=&destinationLng=` | Customer | Estimate distance, duration, and fare without creating a booking |
| GET | `/api/v1/bookings` | Yes | List bookings |
| GET | `/api/v1/bookings/:id` | Yes | Get booking details |
| PATCH | `/api/v1/bookings/:id/status` | Yes | Transition booking state |
| POST | `/api/v1/bookings/:id/cancel` | Yes | Cancel booking |

---

## Inspections

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/inspections` | Yes | Create inspection session |
| GET | `/api/v1/inspections/:id` | Yes | Get inspection details |
| POST | `/api/v1/inspections/:id/photos` | Yes | Upload inspection photo |
| POST | `/api/v1/inspections/:id/photos/upload` | Yes | Store an authenticated image multipart upload and return its server-generated key |
| POST | `/api/v1/inspections/:id/complete` | Yes | Complete inspection |

---

## Trips

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/trips/:id` | Yes | Get trip details |
| POST | `/api/v1/trips/:id/locations` | Driver | Submit GPS location |
| GET | `/api/v1/trips/:id/locations` | Yes | Get location history |
| GET | `/api/v1/trips/:id/report` | Yes | Get trip report |

---

## Admin

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/admin/overview` | Admin | Platform overview stats |
| GET | `/api/v1/admin/trips/live` | Admin | Active trips |
| GET | `/api/v1/admin/drivers` | Admin | Driver list |
| PATCH | `/api/v1/admin/drivers/:id/verify` | Admin | Verify/reject driver |
| GET | `/api/v1/admin/dispatch` | Admin | Dispatch monitoring |

---

## Response Format

### Success
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "perPage": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "BOOKING_INVALID_TRANSITION",
    "message": "Cannot transition from DRAFT to TRIP_STARTED",
    "details": { ... }
  }
}
```
