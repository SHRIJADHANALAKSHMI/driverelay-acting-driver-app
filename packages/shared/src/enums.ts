// ─── Booking States ───
export const BOOKING_STATES = [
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
] as const;

export type BookingState = (typeof BOOKING_STATES)[number];

// Valid state transitions — explicit, no arbitrary jumps
export const BOOKING_TRANSITIONS: Record<BookingState, BookingState[]> = {
  DRAFT: ['REQUESTED', 'CANCELLED'],
  REQUESTED: ['SEARCHING_DRIVER', 'CANCELLED'],
  SEARCHING_DRIVER: ['DRIVER_ASSIGNED', 'CANCELLED'],
  DRIVER_ASSIGNED: ['DRIVER_EN_ROUTE', 'CANCELLED'],
  DRIVER_EN_ROUTE: ['DRIVER_ARRIVED'],
  DRIVER_ARRIVED: ['INSPECTION_PENDING'],
  INSPECTION_PENDING: ['INSPECTION_COMPLETED'],
  INSPECTION_COMPLETED: ['HANDOVER_PENDING'],
  HANDOVER_PENDING: ['VEHICLE_HANDED_OVER'],
  VEHICLE_HANDED_OVER: ['TRIP_STARTED'],
  TRIP_STARTED: ['TRIP_IN_PROGRESS'],
  TRIP_IN_PROGRESS: ['TRIP_PAUSED', 'DESTINATION_REACHED', 'CANCELLED'],
  TRIP_PAUSED: ['TRIP_IN_PROGRESS'],
  DESTINATION_REACHED: ['FINAL_INSPECTION_PENDING'],
  FINAL_INSPECTION_PENDING: ['FINAL_INSPECTION_COMPLETED'],
  FINAL_INSPECTION_COMPLETED: ['TRIP_COMPLETED'],
  TRIP_COMPLETED: ['REPORT_PROCESSING'],
  REPORT_PROCESSING: ['REPORT_READY'],
  REPORT_READY: ['DISPUTED'],
  CANCELLED: [],
  DISPUTED: [],
};

// ─── Trip Types ───
export const TRIP_TYPES = ['VEHICLE_DELIVERY', 'PERSONAL_DRIVER'] as const;
export type TripType = (typeof TRIP_TYPES)[number];

// ─── User Roles ───
export const USER_ROLES = ['CUSTOMER', 'DRIVER', 'ADMIN', 'SUPER_ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// ─── Driver Statuses ───
export const DRIVER_STATUSES = [
  'PENDING_VERIFICATION',
  'VERIFIED',
  'SUSPENDED',
  'REJECTED',
  'INACTIVE',
] as const;
export type DriverStatus = (typeof DRIVER_STATUSES)[number];

// ─── Vehicle Types ───
export const VEHICLE_TYPES = ['BIKE', 'CAR', 'COMMERCIAL', 'OTHER'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

// ─── Inspection Categories ───
export const INSPECTION_CATEGORIES = [
  'FRONT',
  'FRONT_LEFT',
  'FRONT_RIGHT',
  'REAR',
  'REAR_LEFT',
  'REAR_RIGHT',
  'LEFT_SIDE',
  'RIGHT_SIDE',
  'INTERIOR_FRONT',
  'INTERIOR_REAR',
  'DASHBOARD',
  'ODOMETER',
  'TYRES',
  'EXISTING_DAMAGE',
] as const;
export type InspectionCategory = (typeof INSPECTION_CATEGORIES)[number];

export const INSPECTION_CATEGORIES_BY_VEHICLE_TYPE: Record<VehicleType, InspectionCategory[]> = {
  BIKE: ['FRONT', 'LEFT_SIDE', 'REAR', 'RIGHT_SIDE', 'ODOMETER', 'EXISTING_DAMAGE'],
  CAR: [
    'FRONT',
    'FRONT_LEFT',
    'FRONT_RIGHT',
    'REAR',
    'REAR_LEFT',
    'REAR_RIGHT',
    'LEFT_SIDE',
    'RIGHT_SIDE',
    'INTERIOR_FRONT',
    'INTERIOR_REAR',
    'DASHBOARD',
    'ODOMETER',
    'TYRES',
    'EXISTING_DAMAGE',
  ],
  COMMERCIAL: [
    'FRONT',
    'FRONT_LEFT',
    'FRONT_RIGHT',
    'REAR',
    'REAR_LEFT',
    'REAR_RIGHT',
    'LEFT_SIDE',
    'RIGHT_SIDE',
    'INTERIOR_FRONT',
    'INTERIOR_REAR',
    'DASHBOARD',
    'ODOMETER',
    'TYRES',
    'EXISTING_DAMAGE',
  ],
  OTHER: [
    'FRONT',
    'FRONT_LEFT',
    'FRONT_RIGHT',
    'REAR',
    'REAR_LEFT',
    'REAR_RIGHT',
    'LEFT_SIDE',
    'RIGHT_SIDE',
    'INTERIOR_FRONT',
    'INTERIOR_REAR',
    'DASHBOARD',
    'ODOMETER',
    'TYRES',
    'EXISTING_DAMAGE',
  ],
};

// ─── Inspection Stages ───
export const INSPECTION_STAGES = [
  'CUSTOMER_BEFORE_HANDOVER',
  'DRIVER_HANDOVER',
  'TRIP_COMPLETION',
] as const;
export type InspectionStage = (typeof INSPECTION_STAGES)[number];

// ─── AI Condition Results ───
export const CONDITION_RESULT_TYPES = [
  'NO_SIGNIFICANT_CHANGE',
  'EXISTING_DAMAGE',
  'POSSIBLE_NEW_DAMAGE',
  'INCONCLUSIVE',
  'RETAKE_REQUIRED',
] as const;
export type ConditionResultType = (typeof CONDITION_RESULT_TYPES)[number];

// ─── Report States ───
export const REPORT_STATES = [
  'QUEUED',
  'PROCESSING',
  'READY',
  'FAILED',
  'REVIEW_REQUIRED',
] as const;
export type ReportState = (typeof REPORT_STATES)[number];

// ─── Distance Reconciliation ───
export const DISTANCE_RECONCILIATION_STATES = [
  'CONSISTENT',
  'MINOR_DIFFERENCE',
  'SIGNIFICANT_DIFFERENCE',
  'UNABLE_TO_VERIFY',
] as const;
export type DistanceReconciliationState = (typeof DISTANCE_RECONCILIATION_STATES)[number];

// ─── Dispatch ───
export const DISPATCH_REQUEST_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'TIMEOUT',
  'CANCELLED',
] as const;
export type DispatchRequestStatus = (typeof DISPATCH_REQUEST_STATUSES)[number];

// ─── Image Quality Issues ───
export const IMAGE_QUALITY_ISSUES = [
  'TOO_DARK',
  'TOO_BRIGHT',
  'BLURRED',
  'GLARE',
  'LOW_RESOLUTION',
  'CAMERA_OBSTRUCTION',
  'VEHICLE_NOT_VISIBLE',
  'WRONG_ORIENTATION',
  'WRONG_REGION',
  'DUPLICATE',
  'INCOMPLETE',
] as const;
export type ImageQualityIssue = (typeof IMAGE_QUALITY_ISSUES)[number];
