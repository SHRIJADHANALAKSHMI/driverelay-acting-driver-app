import {
  mysqlTable,
  varchar,
  text,
  int,
  float,
  double,
  boolean,
  timestamp,
  json,
  mysqlEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';

// ─── Users ───
export const users = mysqlTable(
  'users',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 20 }),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull(),
    avatarUrl: varchar('avatar_url', { length: 500 }),
    emailVerified: boolean('email_verified').default(false).notNull(),
    phoneVerified: boolean('phone_verified').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: uniqueIndex('users_email_idx').on(table.email),
    idx1: index('users_phone_idx').on(table.phone),
  }),
);

// ─── Roles ───
export const roles = mysqlTable('roles', {
  id: varchar('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(),
  description: varchar('description', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── User Roles ───
export const userRoles = mysqlTable(
  'user_roles',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    roleId: varchar('role_id', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('user_roles_user_idx').on(table.userId),
    idx1: uniqueIndex('user_roles_unique_idx').on(table.userId, table.roleId),
  }),
);

// ─── Drivers ───
export const drivers = mysqlTable(
  'drivers',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    status: mysqlEnum('status', [
      'PENDING_VERIFICATION',
      'VERIFIED',
      'SUSPENDED',
      'REJECTED',
      'INACTIVE',
    ])
      .default('PENDING_VERIFICATION')
      .notNull(),
    licenseNumber: varchar('license_number', { length: 50 }),
    experienceYears: int('experience_years').default(0).notNull(),
    serviceArea: json('service_area').$type<string[]>(),
    isAvailable: boolean('is_available').default(false).notNull(),
    rating: float('rating').default(0).notNull(),
    completedTrips: int('completed_trips').default(0).notNull(),
    cancellationRate: float('cancellation_rate').default(0).notNull(),
    currentLat: double('current_lat'),
    currentLng: double('current_lng'),
    locationUpdatedAt: timestamp('location_updated_at'),
    verifiedAt: timestamp('verified_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: uniqueIndex('drivers_user_idx').on(table.userId),
    idx1: index('drivers_status_idx').on(table.status),
    idx2: index('drivers_available_idx').on(table.isAvailable, table.status),
  }),
);

// ─── Driver Verifications ───
export const driverVerifications = mysqlTable(
  'driver_verifications',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    driverId: varchar('driver_id', { length: 36 }).notNull(),
    documentType: varchar('document_type', { length: 50 }).notNull(),
    documentStorageKey: varchar('document_storage_key', { length: 500 }).notNull(),
    status: mysqlEnum('status', ['PENDING', 'APPROVED', 'REJECTED']).default('PENDING').notNull(),
    reviewedBy: varchar('reviewed_by', { length: 36 }),
    reviewedAt: timestamp('reviewed_at'),
    rejectionReason: text('rejection_reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('driver_verifications_driver_idx').on(table.driverId),
  }),
);

// ─── Vehicles ───
export const vehicles = mysqlTable(
  'vehicles',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    ownerId: varchar('owner_id', { length: 36 }).notNull(),
    vehicleType: mysqlEnum('vehicle_type', ['BIKE', 'CAR', 'COMMERCIAL', 'OTHER']).default('CAR').notNull(),
    make: varchar('make', { length: 100 }).notNull(),
    model: varchar('model', { length: 100 }).notNull(),
    year: int('year').notNull(),
    color: varchar('color', { length: 50 }).notNull(),
    registrationNumber: varchar('registration_number', { length: 20 }).notNull(),
    registrationState: varchar('registration_state', { length: 50 }).notNull(),
    fuelType: mysqlEnum('fuel_type', ['PETROL', 'DIESEL', 'CNG', 'ELECTRIC', 'HYBRID']).notNull(),
    transmission: mysqlEnum('transmission', ['MANUAL', 'AUTOMATIC']).notNull(),
    photoUrl: varchar('photo_url', { length: 500 }),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('vehicles_owner_idx').on(table.ownerId),
    idx1: uniqueIndex('vehicles_reg_idx').on(table.registrationNumber),
  }),
);

// ─── Vehicle Photos ───
export const vehiclePhotos = mysqlTable(
  'vehicle_photos',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    vehicleId: varchar('vehicle_id', { length: 36 }).notNull(),
    storageKey: varchar('storage_key', { length: 500 }).notNull(),
    category: varchar('category', { length: 50 }),
    mimeType: varchar('mime_type', { length: 50 }).notNull(),
    sizeBytes: int('size_bytes').notNull(),
    width: int('width'),
    height: int('height'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('vehicle_photos_vehicle_idx').on(table.vehicleId),
  }),
);

// ─── Bookings ───
export const bookings = mysqlTable(
  'bookings',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    customerId: varchar('customer_id', { length: 36 }).notNull(),
    vehicleId: varchar('vehicle_id', { length: 36 }).notNull(),
    driverId: varchar('driver_id', { length: 36 }),
    tripType: mysqlEnum('trip_type', ['VEHICLE_DELIVERY', 'PERSONAL_DRIVER']).notNull(),
    status: mysqlEnum('status', [
      'DRAFT',
      'REQUESTED',
      'SEARCHING_DRIVER',
      'DRIVER_ASSIGNED',
      'DRIVER_EN_ROUTE',
      'DRIVER_ARRIVED',
      'INSPECTION_PENDING',
      'INSPECTION_COMPLETED',
      'HANDOVER_PENDING',
      'VEHICLE_HANDED_OVER',
      'TRIP_STARTED',
      'TRIP_IN_PROGRESS',
      'TRIP_PAUSED',
      'DESTINATION_REACHED',
      'FINAL_INSPECTION_PENDING',
      'FINAL_INSPECTION_COMPLETED',
      'TRIP_COMPLETED',
      'REPORT_PROCESSING',
      'REPORT_READY',
      'CANCELLED',
      'DISPUTED',
    ])
      .default('DRAFT')
      .notNull(),
    pickupAddress: text('pickup_address').notNull(),
    pickupLat: double('pickup_lat').notNull(),
    pickupLng: double('pickup_lng').notNull(),
    destinationAddress: text('destination_address').notNull(),
    destinationLat: double('destination_lat').notNull(),
    destinationLng: double('destination_lng').notNull(),
    scheduledAt: timestamp('scheduled_at'),
    notes: text('notes'),
    plannedDistanceKm: float('planned_distance_km'),
    plannedDurationMinutes: int('planned_duration_minutes'),
    estimatedPrice: float('estimated_price'),
    finalPrice: float('final_price'),
    cancelledAt: timestamp('cancelled_at'),
    cancellationReason: text('cancellation_reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('bookings_customer_idx').on(table.customerId),
    idx1: index('bookings_driver_idx').on(table.driverId),
    idx2: index('bookings_vehicle_idx').on(table.vehicleId),
    idx3: index('bookings_status_idx').on(table.status),
    idx4: index('bookings_created_idx').on(table.createdAt),
  }),
);

// ─── Booking Events ───
export const bookingEvents = mysqlTable(
  'booking_events',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    fromState: varchar('from_state', { length: 50 }).notNull(),
    toState: varchar('to_state', { length: 50 }).notNull(),
    triggeredBy: varchar('triggered_by', { length: 36 }).notNull(),
    metadata: json('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('booking_events_booking_idx').on(table.bookingId),
    idx1: index('booking_events_created_idx').on(table.createdAt),
  }),
);

// ─── Dispatch Requests ───
export const dispatchRequests = mysqlTable(
  'dispatch_requests',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    driverId: varchar('driver_id', { length: 36 }).notNull(),
    status: mysqlEnum('status', ['PENDING', 'ACCEPTED', 'REJECTED', 'TIMEOUT', 'CANCELLED'])
      .default('PENDING')
      .notNull(),
    score: float('score').notNull(),
    scoreBreakdown: json('score_breakdown').$type<Record<string, number>>(),
    requestedAt: timestamp('requested_at').defaultNow().notNull(),
    respondedAt: timestamp('responded_at'),
    timeoutAt: timestamp('timeout_at').notNull(),
  },
  (table) => ({
    idx0: index('dispatch_requests_booking_idx').on(table.bookingId),
    idx1: index('dispatch_requests_driver_idx').on(table.driverId),
    idx2: index('dispatch_requests_status_idx').on(table.status),
  }),
);

// ─── Trips ───
export const trips = mysqlTable(
  'trips',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    driverId: varchar('driver_id', { length: 36 }).notNull(),
    vehicleId: varchar('vehicle_id', { length: 36 }).notNull(),
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    actualDistanceKm: float('actual_distance_km'),
    actualDurationMinutes: int('actual_duration_minutes'),
    startOdometerKm: float('start_odometer_km'),
    endOdometerKm: float('end_odometer_km'),
    odometerDistanceKm: float('odometer_distance_km'),
    gpsDistanceKm: float('gps_distance_km'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: uniqueIndex('trips_booking_idx').on(table.bookingId),
    idx1: index('trips_driver_idx').on(table.driverId),
    idx2: index('trips_vehicle_idx').on(table.vehicleId),
  }),
);

// ─── Trip Locations ───
export const tripLocations = mysqlTable(
  'trip_locations',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    tripId: varchar('trip_id', { length: 36 }).notNull(),
    lat: double('lat').notNull(),
    lng: double('lng').notNull(),
    accuracy: float('accuracy').notNull(),
    speed: float('speed'),
    heading: float('heading'),
    altitude: float('altitude'),
    timestamp: timestamp('timestamp').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('trip_locations_trip_idx').on(table.tripId),
    idx1: index('trip_locations_timestamp_idx').on(table.tripId, table.timestamp),
  }),
);

// ─── Trip Events ───
export const tripEvents = mysqlTable(
  'trip_events',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    tripId: varchar('trip_id', { length: 36 }).notNull(),
    eventType: varchar('event_type', { length: 50 }).notNull(),
    description: text('description'),
    lat: double('lat'),
    lng: double('lng'),
    metadata: json('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('trip_events_trip_idx').on(table.tripId),
  }),
);

// ─── Route Snapshots ───
export const routeSnapshots = mysqlTable(
  'route_snapshots',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    type: mysqlEnum('type', ['PLANNED', 'ACTUAL']).notNull(),
    distanceKm: float('distance_km').notNull(),
    durationMinutes: int('duration_minutes').notNull(),
    polyline: text('polyline'),
    waypoints: json('waypoints').$type<Array<{ lat: number; lng: number }>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('route_snapshots_booking_idx').on(table.bookingId),
  }),
);

// ─── Inspections ───
export const inspections = mysqlTable(
  'inspections',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    vehicleId: varchar('vehicle_id', { length: 36 }).notNull(),
    inspectorId: varchar('inspector_id', { length: 36 }).notNull(),
    stage: mysqlEnum('stage', [
      'CUSTOMER_BEFORE_HANDOVER',
      'DRIVER_HANDOVER',
      'TRIP_COMPLETION',
    ]).notNull(),
    completedCategories: json('completed_categories').$type<string[]>(),
    totalCategories: int('total_categories').default(13).notNull(),
    isComplete: boolean('is_complete').default(false).notNull(),
    gpsLat: double('gps_lat'),
    gpsLng: double('gps_lng'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => ({
    idx0: index('inspections_booking_idx').on(table.bookingId),
    idx1: index('inspections_vehicle_idx').on(table.vehicleId),
    idx2: index('inspections_inspector_idx').on(table.inspectorId),
  }),
);

// ─── Inspection Items ───
export const inspectionItems = mysqlTable(
  'inspection_items',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    inspectionId: varchar('inspection_id', { length: 36 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    isRequired: boolean('is_required').default(true).notNull(),
    isCompleted: boolean('is_completed').default(false).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    idx0: index('inspection_items_inspection_idx').on(table.inspectionId),
  }),
);

// ─── Inspection Photos ───
export const inspectionPhotos = mysqlTable(
  'inspection_photos',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    inspectionId: varchar('inspection_id', { length: 36 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    storageKey: varchar('storage_key', { length: 500 }).notNull(),
    thumbnailKey: varchar('thumbnail_key', { length: 500 }),
    mimeType: varchar('mime_type', { length: 50 }).notNull(),
    sizeBytes: int('size_bytes').notNull(),
    width: int('width'),
    height: int('height'),
    qualityScore: float('quality_score'),
    qualityIssues: json('quality_issues').$type<string[]>(),
    gpsLat: double('gps_lat'),
    gpsLng: double('gps_lng'),
    capturedAt: timestamp('captured_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    inspectionIdx: index('inspection_photos_inspection_idx').on(table.inspectionId),
    categoryIdx: index('inspection_photos_category_idx').on(table.inspectionId, table.category),
  }),
);

// ─── AI Analysis Results ───
export const aiAnalysisResults = mysqlTable(
  'ai_analysis_results',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    inspectionPhotoId: varchar('inspection_photo_id', { length: 36 }),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    resultType: mysqlEnum('result_type', [
      'NO_SIGNIFICANT_CHANGE',
      'EXISTING_DAMAGE',
      'POSSIBLE_NEW_DAMAGE',
      'INCONCLUSIVE',
      'RETAKE_REQUIRED',
    ]).notNull(),
    description: text('description').notNull(),
    confidence: float('confidence').notNull(),
    requiresReview: boolean('requires_review').default(false).notNull(),
    beforePhotoId: varchar('before_photo_id', { length: 36 }),
    afterPhotoId: varchar('after_photo_id', { length: 36 }),
    evidenceRegion: json('evidence_region').$type<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>(),
    model: varchar('model', { length: 100 }).notNull(),
    modelVersion: varchar('model_version', { length: 50 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    bookingIdx: index('ai_analysis_booking_idx').on(table.bookingId),
    resultTypeIdx: index('ai_analysis_result_type_idx').on(table.resultType),
  }),
);

// ─── Odometer Readings ───
export const odometerReadings = mysqlTable(
  'odometer_readings',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    inspectionId: varchar('inspection_id', { length: 36 }).notNull(),
    photoId: varchar('photo_id', { length: 36 }).notNull(),
    readingKm: float('reading_km').notNull(),
    confidence: float('confidence').notNull(),
    rawOcrText: varchar('raw_ocr_text', { length: 100 }).notNull(),
    model: varchar('model', { length: 100 }).notNull(),
    modelVersion: varchar('model_version', { length: 50 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    inspectionIdx: index('odometer_readings_inspection_idx').on(table.inspectionId),
  }),
);

// ─── Vehicle Condition Findings ───
export const vehicleConditionFindings = mysqlTable(
  'vehicle_condition_findings',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    resultType: varchar('result_type', { length: 50 }).notNull(),
    description: text('description').notNull(),
    confidence: float('confidence').notNull(),
    beforePhotoId: varchar('before_photo_id', { length: 36 }),
    afterPhotoId: varchar('after_photo_id', { length: 36 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    bookingIdx: index('vehicle_findings_booking_idx').on(table.bookingId),
  }),
);

// ─── Reports ───
export const reports = mysqlTable(
  'reports',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    bookingId: varchar('booking_id', { length: 36 }).notNull(),
    tripId: varchar('trip_id', { length: 36 }).notNull(),
    status: mysqlEnum('status', ['QUEUED', 'PROCESSING', 'READY', 'FAILED', 'REVIEW_REQUIRED'])
      .default('QUEUED')
      .notNull(),
    reportData: json('report_data').$type<Record<string, unknown>>(),
    generatedAt: timestamp('generated_at'),
    failureReason: text('failure_reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    bookingIdx: uniqueIndex('reports_booking_idx').on(table.bookingId),
    statusIdx: index('reports_status_idx').on(table.status),
  }),
);

// ─── Notifications ───
export const notifications = mysqlTable(
  'notifications',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    body: text('body').notNull(),
    type: varchar('type', { length: 50 }).notNull(),
    referenceId: varchar('reference_id', { length: 36 }),
    referenceType: varchar('reference_type', { length: 50 }),
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index('notifications_user_idx').on(table.userId),
    unreadIdx: index('notifications_unread_idx').on(table.userId, table.isRead),
  }),
);

// ─── Support Tickets ───
// Device tokens used for notifications that must reach a closed app.
export const pushTokens = mysqlTable('push_tokens', {
  id: varchar('id', { length: 36 }).primaryKey(),
  userId: varchar('user_id', { length: 36 }).notNull(),
  token: varchar('token', { length: 255 }).notNull(),
  platform: varchar('platform', { length: 20 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({ tokenIdx: uniqueIndex('push_tokens_token_idx').on(table.token), userIdx: index('push_tokens_user_idx').on(table.userId) }));

export const supportTickets = mysqlTable(
  'support_tickets',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    bookingId: varchar('booking_id', { length: 36 }),
    subject: varchar('subject', { length: 255 }).notNull(),
    description: text('description').notNull(),
    status: mysqlEnum('status', ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
      .default('OPEN')
      .notNull(),
    priority: mysqlEnum('priority', ['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
      .default('MEDIUM')
      .notNull(),
    assignedTo: varchar('assigned_to', { length: 36 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index('support_tickets_user_idx').on(table.userId),
    statusIdx: index('support_tickets_status_idx').on(table.status),
  }),
);

// ─── Platform Settings (admin-configurable operational knobs) ───
export const platformSettings = mysqlTable('platform_settings', {
  key: varchar('key', { length: 64 }).primaryKey(),
  value: varchar('value', { length: 255 }).notNull(),
  updatedBy: varchar('updated_by', { length: 36 }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Audit Logs ───
export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 50 }).notNull(),
    entityId: varchar('entity_id', { length: 36 }).notNull(),
    changes: json('changes').$type<Record<string, unknown>>(),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: varchar('user_agent', { length: 500 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index('audit_logs_user_idx').on(table.userId),
    entityIdx: index('audit_logs_entity_idx').on(table.entityType, table.entityId),
    createdIdx: index('audit_logs_created_idx').on(table.createdAt),
  }),
);
