import { Router, Request, Response, NextFunction } from 'express';
import { InspectionService } from './inspection.service.js';
import { requireAuth } from '../auth/auth.middleware.js';
import { CreateInspectionSchema, UploadPhotoSchema } from '@driverelay/shared';
import { BadRequestError } from '../common/errors.js';
import { db } from '../db/index.js';
import { drivers } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import multer from 'multer';
import { config } from '../config/env.js';
import { generateStorageKey, imageExtensionForMime, storageProvider } from '../storage/storage.js';
import { validateImageUpload } from '../storage/upload-validation.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.storage.maxUploadBytes },
  fileFilter: (_req, file, callback) => {
    callback(null, Boolean(imageExtensionForMime(file.mimetype)));
  },
});

export const inspectionRouter = Router();
const inspectionService = new InspectionService();

// Helper to resolve the correct ID based on role
const resolveInspectorId = async (req: Request) => {
  const user = req.user!;
  if (user.roles.includes('DRIVER')) {
    const driverRecord = await db.select().from(drivers).where(eq(drivers.userId, user.id)).limit(1);
    if (driverRecord.length > 0) return driverRecord[0].id;
  }
  return user.id; // Customer uses their user ID
};

// Get Inspection by Booking and Stage (Resume endpoint)
inspectionRouter.get('/by-booking/:bookingId/:stage', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inspectorId = await resolveInspectorId(req);
    const result = await inspectionService.getInspectionByBookingAndStage(
      req.params.bookingId as string,
      req.params.stage as string,
      inspectorId
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Create Inspection Session
inspectionRouter.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = CreateInspectionSchema.safeParse(req.body);
    if (!parsedData.success) throw new BadRequestError('Invalid data', parsedData.error.format());

    const inspectorId = await resolveInspectorId(req);
    const result = await inspectionService.createInspection(inspectorId, parsedData.data);
    
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Upload Photo for Inspection
inspectionRouter.post('/:id/photos', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedData = UploadPhotoSchema.safeParse(req.body);
    if (!parsedData.success) throw new BadRequestError('Invalid data', parsedData.error.format());

    const inspectorId = await resolveInspectorId(req);
    await inspectionService.uploadPhoto(req.params.id as string, inspectorId, parsedData.data);
    
    res.status(200).json({ success: true, message: 'Photo uploaded and validated' });
  } catch (error) {
    next(error);
  }
});

inspectionRouter.post('/:id/photos/upload', requireAuth, (req: Request, res: Response, next: NextFunction) => {
  upload.single('photo')(req, res, async (uploadError) => {
    try {
      if (uploadError) throw new BadRequestError(uploadError.message);
      if (!req.file) throw new BadRequestError('An image file is required in the photo field');
      const validation = validateImageUpload(req.file.mimetype, req.file.size, config.storage.maxUploadBytes);
      if (!validation.valid) throw new BadRequestError(validation.reason);
      const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';
      if (!category) throw new BadRequestError('Photo category is required');

      const inspectorId = await resolveInspectorId(req);
      const inspection = await inspectionService.getInspection(req.params.id as string);
      if (inspection.inspectorId !== inspectorId) throw new BadRequestError('Not authorized for this inspection');

      const key = generateStorageKey(req.params.id as string, req.file.mimetype);
      const stored = await storageProvider.putObject({ key, contentType: req.file.mimetype, body: req.file.buffer });
      res.status(201).json({ success: true, data: { key: stored.key, path: stored.path } });
    } catch (error) {
      next(error);
    }
  });
});

// Complete Inspection
inspectionRouter.post('/:id/complete', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inspectorId = await resolveInspectorId(req);
    await inspectionService.completeInspection(req.params.id as string, inspectorId);
    
    res.status(200).json({ success: true, message: 'Inspection completed' });
  } catch (error) {
    next(error);
  }
});
