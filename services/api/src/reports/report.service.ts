import { db } from '../db/index.js';
import { reports, bookings, trips, vehicles, drivers, users, inspections, inspectionPhotos, aiAnalysisResults, odometerReadings } from '../db/schema.js';
import { eq, desc, and } from 'drizzle-orm';
import { NotFoundError } from '../common/errors.js';

export class ReportService {
  async listForCustomer(customerId: string) {
    const records = await db
      .select({
        report: reports,
        booking: bookings,
      })
      .from(reports)
      .innerJoin(bookings, eq(reports.bookingId, bookings.id))
      .where(eq(bookings.customerId, customerId))
      .orderBy(desc(reports.createdAt));

    return Promise.all(records.map((r) => this.decorate(r.report, r.booking)));
  }

  async listForDriver(driverId: string) {
    const records = await db
      .select({
        report: reports,
        booking: bookings,
      })
      .from(reports)
      .innerJoin(bookings, eq(reports.bookingId, bookings.id))
      .where(eq(bookings.driverId, driverId))
      .orderBy(desc(reports.createdAt));

    return Promise.all(records.map((r) => this.decorate(r.report, r.booking)));
  }

  async listAll() {
    const records = await db
      .select({
        report: reports,
        booking: bookings,
      })
      .from(reports)
      .innerJoin(bookings, eq(reports.bookingId, bookings.id))
      .orderBy(desc(reports.createdAt));

    return Promise.all(records.map((r) => this.decorate(r.report, r.booking)));
  }

  async getById(reportId: string, customerId?: string) {
    const records = await db
      .select({
        report: reports,
        booking: bookings,
      })
      .from(reports)
      .innerJoin(bookings, eq(reports.bookingId, bookings.id))
      .where(eq(reports.id, reportId))
      .limit(1);

    if (records.length === 0) throw new NotFoundError('Report not found');
    const { report, booking } = records[0];
    if (customerId && booking.customerId !== customerId) throw new NotFoundError('Report not found');

    const detail = await this.decorate(report, booking);
    return { ...detail, full: await this.buildFullReport(report, booking) };
  }

  async buildFullReport(report: typeof reports.$inferSelect, booking: typeof bookings.$inferSelect) {
    const [tripRecords, inspectionRecords, findingRecords, odometerRecords] = await Promise.all([
      db.select().from(trips).where(eq(trips.bookingId, booking.id)).limit(1),
      db.select().from(inspections).where(eq(inspections.bookingId, booking.id)),
      db.select().from(aiAnalysisResults).where(eq(aiAnalysisResults.bookingId, booking.id)),
      db.select().from(odometerReadings).where(eq(odometerReadings.id, odometerReadings.id)).limit(0),
    ]);

    const trip = tripRecords[0] ?? null;
    const inspectionsArr = inspectionRecords;
    const findings = findingRecords;

    // Resolve names
    let vehicle: typeof vehicles.$inferSelect | null = null;
    let driver: typeof drivers.$inferSelect | null = null;
    let driverUser: typeof users.$inferSelect | null = null;
    if (booking.vehicleId) {
      const v = await db.select().from(vehicles).where(eq(vehicles.id, booking.vehicleId)).limit(1);
      vehicle = v[0] ?? null;
    }
    if (booking.driverId) {
      const d = await db.select().from(drivers).where(eq(drivers.id, booking.driverId)).limit(1);
      driver = d[0] ?? null;
      if (driver) {
        const u = await db.select().from(users).where(eq(users.id, driver.userId)).limit(1);
        driverUser = u[0] ?? null;
      }
    }

    // Inspection photos grouped by stage
    const photoGroups: Record<string, Array<{ id: string; category: string; storageKey: string }>> = {};
    for (const insp of inspectionsArr) {
      const photos = await db.select().from(inspectionPhotos).where(eq(inspectionPhotos.inspectionId, insp.id));
      photoGroups[insp.stage] = photos.map((p) => ({ id: p.id, category: p.category, storageKey: p.storageKey }));
    }

    return {
      tripSummary: {
        bookingId: booking.id,
        tripType: booking.tripType,
        vehicleMake: vehicle?.make ?? null,
        vehicleModel: vehicle?.model ?? null,
        vehicleRegistration: vehicle?.registrationNumber ?? null,
        driverName: driverUser ? `${driverUser.firstName} ${driverUser.lastName}` : null,
        pickupAddress: booking.pickupAddress,
        destinationAddress: booking.destinationAddress,
        scheduledAt: booking.scheduledAt ? booking.scheduledAt.toISOString() : null,
        startedAt: trip?.startedAt ? trip.startedAt.toISOString() : null,
        completedAt: trip?.completedAt ? trip.completedAt.toISOString() : null,
        plannedDistanceKm: booking.plannedDistanceKm,
        actualDistanceKm: trip?.actualDistanceKm ?? null,
        gpsDistanceKm: trip?.gpsDistanceKm ?? null,
        odometerDistanceKm: trip?.odometerDistanceKm ?? null,
        estimatedPrice: booking.estimatedPrice,
        finalPrice: booking.finalPrice,
      },
      inspections: inspectionsArr.map((i) => ({
        id: i.id,
        stage: i.stage,
        isComplete: i.isComplete,
        completedCategories: i.completedCategories,
        totalCategories: i.totalCategories,
        photos: photoGroups[i.stage] ?? [],
      })),
      findings: findings.map((f) => ({
        id: f.id,
        category: f.category,
        resultType: f.resultType,
        description: f.description,
        confidence: f.confidence,
        requiresReview: f.requiresReview,
        beforePhotoId: f.beforePhotoId,
        afterPhotoId: f.afterPhotoId,
        model: f.model,
        modelVersion: f.modelVersion,
      })),
      reportStatus: report.status,
      reportData: report.reportData,
    };
  }

  private async decorate(report: typeof reports.$inferSelect, booking: typeof bookings.$inferSelect) {
    return {
      id: report.id,
      bookingId: report.bookingId,
      tripId: report.tripId,
      status: report.status,
      tripType: booking.tripType,
      pickupAddress: booking.pickupAddress,
      destinationAddress: booking.destinationAddress,
      scheduledAt: booking.scheduledAt ? booking.scheduledAt.toISOString() : null,
      createdAt: report.createdAt.toISOString(),
      generatedAt: report.generatedAt ? report.generatedAt.toISOString() : null,
      failureReason: report.failureReason ?? null,
    };
  }
}
