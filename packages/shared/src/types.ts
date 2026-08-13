import type {
  BookingState,
  TripType,
  UserRole,
  DriverStatus,
  InspectionCategory,
  InspectionStage,
  ConditionResultType,
  ReportState,
  DistanceReconciliationState,
  DispatchRequestStatus,
  ImageQualityIssue,
} from './enums';

// ─── User ───
export interface User {
  id: string;
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile extends User {
  roles: UserRole[];
  driver?: DriverProfile;
}

// ─── Driver ───
export interface DriverProfile {
  id: string;
  userId: string;
  status: DriverStatus;
  licenseNumber?: string;
  experienceYears: number;
  serviceArea: string[];
  isAvailable: boolean;
  rating: number;
  completedTrips: number;
  cancellationRate: number;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DriverVerification {
  id: string;
  driverId: string;
  documentType: string;
  documentUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

// ─── Vehicle ───
export interface Vehicle {
  id: string;
  ownerId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  registrationState: string;
  fuelType: 'PETROL' | 'DIESEL' | 'CNG' | 'ELECTRIC' | 'HYBRID';
  transmission: 'MANUAL' | 'AUTOMATIC';
  photoUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Booking ───
export interface Booking {
  id: string;
  customerId: string;
  vehicleId: string;
  driverId?: string;
  tripType: TripType;
  status: BookingState;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  scheduledAt?: string;
  notes?: string;
  plannedDistanceKm?: number;
  plannedDurationMinutes?: number;
  estimatedPrice?: number;
  finalPrice?: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingEvent {
  id: string;
  bookingId: string;
  fromState: BookingState;
  toState: BookingState;
  triggeredBy: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

// ─── Trip ───
export interface Trip {
  id: string;
  bookingId: string;
  driverId: string;
  vehicleId: string;
  startedAt?: string;
  completedAt?: string;
  actualDistanceKm?: number;
  actualDurationMinutes?: number;
  startOdometerKm?: number;
  endOdometerKm?: number;
  odometerDistanceKm?: number;
  gpsDistanceKm?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TripLocation {
  id: string;
  tripId: string;
  lat: number;
  lng: number;
  accuracy: number;
  speed?: number;
  heading?: number;
  altitude?: number;
  timestamp: string;
}

// ─── Inspection ───
export interface Inspection {
  id: string;
  bookingId: string;
  vehicleId: string;
  inspectorId: string;
  stage: InspectionStage;
  completedCategories: InspectionCategory[];
  totalCategories: number;
  isComplete: boolean;
  gpsLat?: number;
  gpsLng?: number;
  createdAt: string;
  completedAt?: string;
}

export interface InspectionPhoto {
  id: string;
  inspectionId: string;
  category: InspectionCategory;
  storageKey: string;
  thumbnailKey?: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  qualityScore?: number;
  qualityIssues?: ImageQualityIssue[];
  gpsLat?: number;
  gpsLng?: number;
  capturedAt: string;
  createdAt: string;
}

// ─── AI Analysis ───
export interface AIAnalysisResult {
  id: string;
  inspectionPhotoId?: string;
  bookingId: string;
  category: InspectionCategory;
  resultType: ConditionResultType;
  description: string;
  confidence: number;
  requiresReview: boolean;
  beforePhotoId?: string;
  afterPhotoId?: string;
  evidenceRegion?: { x: number; y: number; width: number; height: number };
  model: string;
  modelVersion: string;
  createdAt: string;
}

export interface OdometerReading {
  id: string;
  inspectionId: string;
  photoId: string;
  readingKm: number;
  confidence: number;
  rawOcrText: string;
  model: string;
  modelVersion: string;
  createdAt: string;
}

// ─── Route ───
export interface RouteSnapshot {
  id: string;
  bookingId: string;
  type: 'PLANNED' | 'ACTUAL';
  distanceKm: number;
  durationMinutes: number;
  polyline?: string;
  waypoints?: Array<{ lat: number; lng: number }>;
  createdAt: string;
}

export interface DistanceReconciliation {
  plannedDistanceKm: number;
  gpsDistanceKm: number;
  odometerDistanceKm: number;
  gpsDifferenceKm: number;
  gpsDifferencePercent: number;
  odometerDifferenceKm: number;
  odometerDifferencePercent: number;
  status: DistanceReconciliationState;
}

// ─── Report ───
export interface TripReport {
  id: string;
  bookingId: string;
  tripId: string;
  status: ReportState;
  tripSummary?: TripReportSummary;
  distanceReconciliation?: DistanceReconciliation;
  findings: AIAnalysisResult[];
  generatedAt?: string;
  createdAt: string;
}

export interface TripReportSummary {
  tripType: TripType;
  vehicleMake: string;
  vehicleModel: string;
  vehicleRegistration: string;
  driverName: string;
  pickupAddress: string;
  destinationAddress: string;
  startedAt: string;
  completedAt: string;
  durationMinutes: number;
  overallCondition: ConditionResultType;
  totalFindings: number;
  aiConfidence: number;
}

// ─── Dispatch ───
export interface DispatchRequest {
  id: string;
  bookingId: string;
  driverId: string;
  status: DispatchRequestStatus;
  score: number;
  scoreBreakdown: DispatchScoreBreakdown;
  requestedAt: string;
  respondedAt?: string;
  timeoutAt: string;
}

export interface DispatchScoreBreakdown {
  pickupScore: number;
  availabilityScore: number;
  verificationScore: number;
  ratingScore: number;
  reliabilityScore: number;
  destinationCompatibility: number;
  experienceScore: number;
  totalScore: number;
}

// ─── Notification ───
export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  referenceId?: string;
  referenceType?: string;
  isRead: boolean;
  createdAt: string;
}

// ─── Support ───
export interface SupportTicket {
  id: string;
  userId: string;
  bookingId?: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── API Responses ───
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: PaginationMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}
