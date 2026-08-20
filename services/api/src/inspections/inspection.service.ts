import { db } from '../db/index.js';
import { inspections, inspectionItems, inspectionPhotos, bookings, vehicles } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';
import type { CreateInspectionDTO, UploadPhotoDTO, InspectionDTO, InspectionPhotoDTO, VehicleType, InspectionCategory } from '@driverelay/shared';
import { INSPECTION_CATEGORIES_BY_VEHICLE_TYPE } from '@driverelay/shared';
import { NotFoundError, ConflictError } from '../common/errors.js';
import axios from 'axios';
import { config } from '../config/env.js';
import { notificationService } from '../notifications/notification.service.js';

export class InspectionService {
  private getCategoriesForVehicleType(vehicleType: string | null | undefined): InspectionCategory[] {
    const vType = (vehicleType || 'CAR') as VehicleType;
    return INSPECTION_CATEGORIES_BY_VEHICLE_TYPE[vType] || INSPECTION_CATEGORIES_BY_VEHICLE_TYPE.CAR;
  }

  async createInspection(inspectorId: string, data: CreateInspectionDTO): Promise<InspectionDTO> {
    const bookingRecord = await db.select().from(bookings).where(eq(bookings.id, data.bookingId)).limit(1);
    if (bookingRecord.length === 0) throw new NotFoundError('Booking not found');
    const booking = bookingRecord[0];

    // Verify inspector (driver or customer depending on stage)
    if (data.stage === 'CUSTOMER_BEFORE_HANDOVER' && booking.customerId !== inspectorId) {
      throw new ConflictError('Not authorized for this booking');
    }
    if ((data.stage === 'DRIVER_HANDOVER' || data.stage === 'TRIP_COMPLETION') && booking.driverId !== inspectorId) {
      throw new ConflictError('Not authorized for this booking');
    }

    // Check if inspection for this stage already exists
    const existing = await db.select().from(inspections).where(
      and(eq(inspections.bookingId, data.bookingId), eq(inspections.stage, data.stage))
    ).limit(1);

    if (existing.length > 0) {
      throw new ConflictError('Inspection for this stage already exists');
    }

    // Determine categories based on vehicle type
    let vehicleType: VehicleType = 'CAR';
    if (booking.vehicleId) {
      const vehicleRecord = await db.select().from(vehicles).where(eq(vehicles.id, booking.vehicleId)).limit(1);
      if (vehicleRecord.length > 0 && vehicleRecord[0].vehicleType) {
        vehicleType = vehicleRecord[0].vehicleType as VehicleType;
      }
    }

    const categories = this.getCategoriesForVehicleType(vehicleType);
    const inspectionId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.insert(inspections).values({
        id: inspectionId,
        bookingId: data.bookingId,
        vehicleId: booking.vehicleId,
        inspectorId,
        stage: data.stage,
        totalCategories: categories.length,
      });

      const itemsToInsert = categories.map((category) => ({
        id: crypto.randomUUID(),
        inspectionId,
        category,
        isRequired: category !== 'EXISTING_DAMAGE',
      }));

      await tx.insert(inspectionItems).values(itemsToInsert);
    });

    return this.getInspection(inspectionId);
  }

  async getInspection(inspectionId: string): Promise<InspectionDTO> {
    const record = await db.select().from(inspections).where(eq(inspections.id, inspectionId)).limit(1);
    if (record.length === 0) throw new NotFoundError('Inspection not found');
    const r = record[0];

    const items = await db.select().from(inspectionItems).where(eq(inspectionItems.inspectionId, inspectionId));
    const categories = items.map((it) => it.category as InspectionCategory);
    const requiredItems = items.filter((it) => it.isRequired);

    const photosRecords = await db.select().from(inspectionPhotos).where(eq(inspectionPhotos.inspectionId, inspectionId));
    const photos: InspectionPhotoDTO[] = photosRecords.map((p) => ({
      id: p.id,
      category: p.category as InspectionCategory,
      storageKey: p.storageKey,
      thumbnailKey: p.thumbnailKey,
      mimeType: p.mimeType,
      sizeBytes: p.sizeBytes,
      width: p.width,
      height: p.height,
      qualityScore: p.qualityScore,
      capturedAt: p.capturedAt.toISOString(),
    }));

    const completedCategories = typeof r.completedCategories === 'string'
      ? JSON.parse(r.completedCategories)
      : (r.completedCategories || []);

    return {
      id: r.id,
      bookingId: r.bookingId,
      vehicleId: r.vehicleId,
      inspectorId: r.inspectorId,
      stage: r.stage,
      isComplete: r.isComplete,
      completedCategories,
      totalCategories: r.totalCategories,
      totalRequiredCategories: requiredItems.length,
      categories: categories.length > 0 ? categories : this.getCategoriesForVehicleType('CAR'),
      photos,
    };
  }

  async getInspectionByBookingAndStage(bookingId: string, stage: string, inspectorId?: string): Promise<InspectionDTO> {
    const records = await db.select().from(inspections).where(
      and(eq(inspections.bookingId, bookingId), eq(inspections.stage, stage as any))
    ).limit(1);

    if (records.length === 0) {
      throw new NotFoundError('Inspection not found for this stage');
    }

    const inspection = records[0];
    if (inspectorId && inspection.inspectorId !== inspectorId) {
      // Authorized check
      const bookingRecord = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      if (bookingRecord.length > 0) {
        const b = bookingRecord[0];
        if (b.customerId !== inspectorId && b.driverId !== inspectorId) {
          throw new ConflictError('Not authorized for this inspection');
        }
      }
    }

    return this.getInspection(inspection.id);
  }

  async uploadPhoto(inspectionId: string, inspectorId: string, data: UploadPhotoDTO): Promise<void> {
    const record = await db.select().from(inspections).where(eq(inspections.id, inspectionId)).limit(1);
    if (record.length === 0) throw new NotFoundError('Inspection not found');
    const inspection = record[0];

    if (inspection.inspectorId !== inspectorId) throw new ConflictError('Not authorized');
    if (inspection.isComplete) throw new ConflictError('Inspection already completed');

    let qualityScore: number | null = null;
    try {
      const aiResponse = await axios.post(
        `${config.services.ai}/ai/image-quality`,
        {
          storage_key: data.storageKey,
          category: data.category,
        },
        { timeout: 8000 }
      );
      const { quality_score } = aiResponse.data;
      if (typeof quality_score === 'number') qualityScore = quality_score;
    } catch (error: any) {
      console.warn('AI quality service unreachable — accepting photo:', error.message);
    }

    await db.transaction(async (tx) => {
      // Insert Photo
      await tx.insert(inspectionPhotos).values({
        id: crypto.randomUUID(),
        inspectionId,
        category: data.category,
        storageKey: data.storageKey,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        width: data.width,
        height: data.height,
        gpsLat: data.gpsLat,
        gpsLng: data.gpsLng,
        qualityScore: qualityScore ?? 0.5,
        capturedAt: new Date(),
      });

      // Update item as completed in inspectionItems
      await tx.update(inspectionItems)
        .set({ isCompleted: true })
        .where(and(eq(inspectionItems.inspectionId, inspectionId), eq(inspectionItems.category, data.category)));

      // Update completed categories list on inspection
      const completed = typeof inspection.completedCategories === 'string'
        ? JSON.parse(inspection.completedCategories)
        : (inspection.completedCategories || []);

      if (!completed.includes(data.category)) {
        completed.push(data.category);
        await tx.update(inspections)
          .set({ completedCategories: completed })
          .where(eq(inspections.id, inspectionId));
      }
    });
  }

  async completeInspection(inspectionId: string, inspectorId: string): Promise<void> {
    const record = await db.select().from(inspections).where(eq(inspections.id, inspectionId)).limit(1);
    if (record.length === 0) throw new NotFoundError('Inspection not found');
    const inspection = record[0];

    if (inspection.inspectorId !== inspectorId) throw new ConflictError('Not authorized');

    const items = await db.select().from(inspectionItems).where(eq(inspectionItems.inspectionId, inspectionId));
    const requiredItems = items.filter((it) => it.isRequired);
    const completedRequired = requiredItems.filter((it) => it.isCompleted);

    if (completedRequired.length < requiredItems.length) {
      throw new ConflictError(
        `Incomplete inspection. ${completedRequired.length}/${requiredItems.length} required categories completed.`
      );
    }

    await db.transaction(async (tx) => {
      await tx.update(inspections)
        .set({ isComplete: true, completedAt: new Date() })
        .where(eq(inspections.id, inspectionId));

      // Update Booking state based on stage
      let nextStatus = '';
      if (inspection.stage === 'CUSTOMER_BEFORE_HANDOVER' || inspection.stage === 'DRIVER_HANDOVER') {
        nextStatus = 'INSPECTION_COMPLETED';
      } else if (inspection.stage === 'TRIP_COMPLETION') {
        nextStatus = 'REPORT_PROCESSING';
      }

      if (nextStatus) {
        await tx.update(bookings)
          .set({ status: nextStatus as any, updatedAt: new Date() })
          .where(eq(bookings.id, inspection.bookingId));
      }
    });

    // Notify the other party that the inspection is complete
    const bookingRecords = await db.select().from(bookings).where(eq(bookings.id, inspection.bookingId)).limit(1);
    if (bookingRecords.length > 0) {
      const booking = bookingRecords[0];
      const notifyUser = booking.customerId === inspectorId ? booking.driverId : booking.customerId;
      if (notifyUser) {
        const { users } = await import('../db/schema.js');
        const userRecords = await db.select().from(users).where(eq(users.id, notifyUser)).limit(1);
        if (userRecords.length > 0) {
          await notificationService.create({
            userId: userRecords[0].id,
            title: 'Vehicle inspection complete',
            body: 'The vehicle inspection photos have been recorded. Handover can now proceed.',
            type: 'INSPECTION_COMPLETED',
            referenceId: inspection.bookingId,
            referenceType: 'BOOKING',
          });
        }
      }
    }

    // If TRIP_COMPLETION, trigger async AI report generation
    if (inspection.stage === 'TRIP_COMPLETION') {
      axios.post(`${config.services.ai}/ai/report`, { booking_id: inspection.bookingId }).catch(console.error);
    }
  }
}

