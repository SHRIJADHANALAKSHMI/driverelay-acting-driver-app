# DriveRelay — Database Architecture

## Database: TiDB Cloud

TiDB Cloud provides a MySQL-compatible distributed SQL database. We use the **Starter** (serverless) tier for development and the **Dedicated** tier for production.

### TiDB Compatibility Notes
- ✅ Foreign keys (GA since v8.5.0)
- ✅ Standard indexes (B-tree, unique, composite)
- ✅ JSON columns
- ✅ ENUM columns
- ❌ Stored procedures / triggers (not supported)
- ❌ FULLTEXT indexes (not needed — application-layer search)
- ❌ SPATIAL indexes (not needed)

### ORM: Drizzle ORM
Using `drizzle-orm/tidb-serverless` driver for native TiDB Cloud integration over HTTPS.

## Schema Overview (26 Tables)

### Core User Tables
| Table | Purpose |
|---|---|
| `users` | All platform users (customers, drivers, admins) |
| `roles` | Role definitions (CUSTOMER, DRIVER, ADMIN, SUPER_ADMIN) |
| `user_roles` | Many-to-many user ↔ role mapping |

### Driver Tables
| Table | Purpose |
|---|---|
| `drivers` | Driver-specific profile data, status, rating, location |
| `driver_verifications` | Verification documents and approval status |

### Vehicle Tables
| Table | Purpose |
|---|---|
| `vehicles` | Customer-owned vehicles |
| `vehicle_photos` | Vehicle photo metadata |

### Booking & Trip Tables
| Table | Purpose |
|---|---|
| `bookings` | Booking records with full state machine |
| `booking_events` | State transition audit trail |
| `dispatch_requests` | Driver dispatch attempts with scores |
| `trips` | Active/completed trip data |
| `trip_locations` | GPS location history (high-frequency writes) |
| `trip_events` | Trip lifecycle events |
| `route_snapshots` | Planned and actual route data |

### Inspection Tables
| Table | Purpose |
|---|---|
| `inspections` | Inspection sessions (3 stages per booking) |
| `inspection_items` | Individual checklist items per inspection |
| `inspection_photos` | Photo metadata per inspection item |

### AI Tables
| Table | Purpose |
|---|---|
| `ai_analysis_results` | AI comparison and analysis outputs |
| `odometer_readings` | OCR-extracted odometer values |
| `vehicle_condition_findings` | Before/after condition findings |
| `reports` | Generated trip reports |

### Platform Tables
| Table | Purpose |
|---|---|
| `notifications` | User notifications |
| `support_tickets` | Support requests |
| `audit_logs` | System-wide audit trail |

## Indexing Strategy

Indexes are designed around real query patterns:
- **Users**: email (unique), phone
- **Drivers**: user_id (unique), status, availability + status (composite)
- **Vehicles**: owner_id, registration_number (unique)
- **Bookings**: customer_id, driver_id, vehicle_id, status, created_at
- **Trip locations**: trip_id + timestamp (composite — range queries on location history)
- **Inspections**: booking_id, vehicle_id, inspector_id
- **AI results**: booking_id, result_type
- **Audit logs**: user_id, entity_type + entity_id (composite), created_at

## Primary Key Strategy

All tables use `VARCHAR(36)` UUIDs as primary keys. This is optimal for TiDB's distributed architecture because:
- UUID distribution prevents write hotspots on a single TiKV node
- Auto-increment IDs would create sequential write pressure
- UUIDs are generated application-side, reducing database round trips
