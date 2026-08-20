import { z } from 'zod';
import { VEHICLE_TYPES, type VehicleType, type InspectionCategory } from './enums';

// Registration
export const RegisterCustomerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});
export type RegisterCustomerDTO = z.infer<typeof RegisterCustomerSchema>;

export const RegisterDriverSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});
export type RegisterDriverDTO = z.infer<typeof RegisterDriverSchema>;

// Login
export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});
export type LoginDTO = z.infer<typeof LoginSchema>;

// Response DTOs
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
  };
  accessToken: string;
}

// Vehicles
export const AddVehicleSchema = z.object({
  vehicleType: z.enum(VEHICLE_TYPES).default('CAR'),
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1980).max(new Date().getFullYear() + 1),
  color: z.string().min(1),
  registrationNumber: z.string().min(1),
  registrationState: z.string().min(1),
  fuelType: z.enum(['PETROL', 'DIESEL', 'CNG', 'ELECTRIC', 'HYBRID']),
  transmission: z.enum(['MANUAL', 'AUTOMATIC']),
});
export type AddVehicleDTO = z.infer<typeof AddVehicleSchema>;

export interface VehicleDTO {
  id: string;
  vehicleType: VehicleType;
  make: string;
  model: string;
  year: number;
  color: string;
  registrationNumber: string;
  registrationState: string;
  fuelType: string;
  transmission: string;
  isActive: boolean;
  createdAt: string;
}

// Drivers
export const SubmitVerificationSchema = z.object({
  licenseNumber: z.string().min(1),
  documentStorageKey: z.string().min(1), // Mocked for MVP
});
export type SubmitVerificationDTO = z.infer<typeof SubmitVerificationSchema>;

export interface DriverProfileDTO {
  id: string;
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | 'SUSPENDED' | 'REJECTED' | 'INACTIVE';
  licenseNumber: string | null;
  experienceYears: number;
  isAvailable: boolean;
  rating: number;
  completedTrips: number;
  cancellationRate: number;
  verifiedAt: string | null;
}

// Bookings
export const CreateBookingSchema = z.object({
  vehicleId: z.string().uuid(),
  tripType: z.enum(['VEHICLE_DELIVERY', 'PERSONAL_DRIVER']),
  pickupAddress: z.string().min(5),
  pickupLat: z.number(),
  pickupLng: z.number(),
  destinationAddress: z.string().min(5),
  destinationLat: z.number(),
  destinationLng: z.number(),
  scheduledAt: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateBookingDTO = z.infer<typeof CreateBookingSchema>;

export interface BookingDTO {
  id: string;
  customerId: string;
  vehicleId: string;
  driverId: string | null;
  driverName?: string | null;
  driverRating?: number | null;
  driverPhone?: string | null;
  vehicleLabel?: string | null;
  vehicleType?: string | null;
  customerPhone?: string | null;
  tripType: string;
  status: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  scheduledAt: string | null;
  notes?: string | null;
  plannedDistanceKm?: number | null;
  plannedDurationMinutes?: number | null;
  estimatedPrice?: number | null;
  finalPrice?: number | null;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DispatchRequestDTO {
  id: string;
  bookingId: string;
  status: string;
  pickupAddress: string;
  destinationAddress: string;
  tripType: string;
  estimatedPrice: number;
  requestedAt: string;
  timeoutAt: string;
}

// Inspections
export const CreateInspectionSchema = z.object({
  bookingId: z.string().uuid(),
  stage: z.enum(['CUSTOMER_BEFORE_HANDOVER', 'DRIVER_HANDOVER', 'TRIP_COMPLETION']),
});
export type CreateInspectionDTO = z.infer<typeof CreateInspectionSchema>;

export const UploadPhotoSchema = z.object({
  category: z.string().min(1),
  storageKey: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),
  gpsLat: z.number().optional(),
  gpsLng: z.number().optional(),
});
export type UploadPhotoDTO = z.infer<typeof UploadPhotoSchema>;

export interface InspectionPhotoDTO {
  id: string;
  category: InspectionCategory;
  storageKey: string;
  thumbnailKey?: string | null;
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  qualityScore?: number | null;
  capturedAt: string;
}

export interface InspectionDTO {
  id: string;
  bookingId: string;
  vehicleId: string;
  inspectorId: string;
  stage: string;
  isComplete: boolean;
  completedCategories: string[];
  totalCategories: number;
  totalRequiredCategories?: number;
  categories?: InspectionCategory[];
  photos?: InspectionPhotoDTO[];
}



