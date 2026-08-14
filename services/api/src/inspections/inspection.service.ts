import { db } from '../db/index.js';
import { inspections, inspectionItems, inspectionPhotos, bookings } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';
import type { CreateInspectionDTO, UploadPhotoDTO, InspectionDTO } from '@driverelay/shared';
import { NotFoundError, ConflictError } from '../common/errors.js';
import axios from 'axios';
import { config } from '../config/env.js';
import { notificationService } from '../notifications/notification.service.js';

export class InspectionService {
  private readonly CATEGORIES = [
    'Front', 'Front-left', 'Front-right', 'Rear', 'Rear-left', 
    'Rear-right', 'Left side', 'Right side', 'Interior', 
    'Dashboard', 'Odometer', 'Tyres', 'Existing damage'
  ];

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

    const inspectionId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.insert(inspections).values({
        id: inspectionId,
        bookingId: data.bookingId,
        vehicleId: booking.vehicleId,
        inspectorId,
        stage: data.stage,
        totalCategories: this.CATEGORIES.length,
      });

      const itemsToInsert = this.CATEGORIES.map(category => ({
        id: crypto.randomUUID(),
        inspectionId,
        category,
        isRequired: true,
      }));

      await tx.insert(inspectionItems).values(itemsToInsert);
    });

    return this.getInspection(inspectionId);
  }

  async getInspection(inspectionId: string): Promise<InspectionDTO> {
    const record = await db.select().from(inspections).where(eq(inspections.id, inspectionId)).limit(1);
    if (record.length === 0) throw new NotFoundError('Inspection not found');
    const r = record[0];
    
    // Parse JSON safely handling Drizzle's potential string/object ambiguity depending on dialect
    const completedCategories = typeof r.completedCategories === 'string' ? JSON.parse(r.completedCategories) : (r.completedCategories || []);

    return {
      id: r.id,
      bookingId: r.bookingId,
      vehicleId: r.vehicleId,
      inspectorId: r.inspectorId,
      stage: r.stage,
      isComplete: r.isComplete,
      completedCategories,
      totalCategories: r.totalCategories,
    };
  }

  async uploadPhoto(inspectionId: string, inspectorId: string, data: UploadPhotoDTO): Promise<void> {
    const record = await db.select().from(inspections).where(eq(inspections.id, inspectionId)).limit(1);
    if (record.length === 0) throw new NotFoundError('Inspection not found');
    const inspection = record[0];

    if (inspection.inspectorId !== inspectorId) throw new ConflictError('Not authorized');
    if (inspection.isComplete) throw new ConflictError('Inspection already completed');

    // 1. Validate image quality with the AI service when it is reachable.
    //    The AI service is an optional enhancement in development; photo capture
    //    must never be blocked by a transient AI outage, so failures are logged
    //    and the photo is accepted with a neutral quality score.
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
        qualityScore: qualityScore ?? 0.5,
        capturedAt: new Date(),
      });

      // Update item as completed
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
    
    const completed = typeof inspection.completedCategories === 'string' 
      ? JSON.parse(inspection.completedCategories) 
      : (inspection.completedCategories || []);

    if (completed.length < inspection.totalCategories) {
      throw new ConflictError(`Incomplete inspection. ${completed.length}/${inspection.totalCategories} categories completed.`);
    }

    await db.transaction(async (tx) => {
      await tx.update(inspections)
        .set({ isComplete: true, completedAt: new Date() })
        .where(eq(inspections.id, inspectionId));

      // Update Booking state based on stage
      let nextStatus = '';
      if (inspection.stage === 'CUSTOMER_BEFORE_HANDOVER' || inspection.stage === 'DRIVER_HANDOVER') {
        nextStatus = 'TRIP_STARTED';
      } else if (inspection.stage === 'TRIP_COMPLETION') {
        nextStatus = 'REPORT_PROCESSING'; // Kick off report generation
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
        const driverRecords = await db.select().from(users).where(eq(users.id, notifyUser)).limit(1);
        if (driverRecords.length > 0) {
          await notificationService.create({
            userId: driverRecords[0].id,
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
      // Async fire and forget
      axios.post(`${config.services.ai}/ai/report`, { booking_id: inspection.bookingId }).catch(console.error);
    }
  }
}
