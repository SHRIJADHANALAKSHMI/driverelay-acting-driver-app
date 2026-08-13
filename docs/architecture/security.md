# DriveRelay — Security Architecture

## Authentication

### JWT Token Strategy
- **Access Token**: Short-lived (7 days), signed with HS256
- **Refresh Token**: Long-lived (30 days), stored server-side
- Password hashing: bcrypt with 12 salt rounds
- Token rotation on refresh

### Authorization (RBAC)
Four roles: `CUSTOMER`, `DRIVER`, `ADMIN`, `SUPER_ADMIN`

Each API endpoint validates:
1. Valid JWT token (authentication)
2. User has required role (authorization)
3. Resource belongs to user (ownership check)

## Data Security

### Object Storage
- All images stored in private Cloudflare R2 bucket
- Access via time-limited signed URLs (15-minute expiry)
- No public bucket access
- Server-side encryption at rest

### Database
- TiDB Cloud with TLS encryption in transit
- Credentials in environment variables (never in source code)
- Parameterized queries via Drizzle ORM (SQL injection prevention)

### Location Data
- GPS data only collected during active trips
- Only trip participants (customer, assigned driver) can access trip location
- Admin access requires ADMIN role
- Location tracking stops when trip ends

## Input Validation
- All API inputs validated with Zod schemas
- File upload restrictions: type, size, dimensions
- Rate limiting on authentication endpoints
- Request body size limits (10MB)

## Privacy
- Explicit user consent for: location tracking, image collection, AI analysis
- Driver documents accessible only to the driver and admin reviewers
- Trip history accessible only to trip participants
- Audit logs for all sensitive operations

## Infrastructure
- HTTPS everywhere (Vercel, Render auto-TLS)
- CORS restricted to known origins
- Helmet.js security headers
- No secrets in source code — all via environment variables
