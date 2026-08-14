import { db } from '../db/index.js';
import { vehicles } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';
import type { AddVehicleDTO, VehicleDTO } from '@driverelay/shared';
import { NotFoundError } from '../common/errors.js';

export class VehicleService {
  async addVehicle(ownerId: string, data: AddVehicleDTO): Promise<VehicleDTO> {
    const vehicleId = crypto.randomUUID();

    await db.insert(vehicles).values({
      id: vehicleId,
      ownerId,
      vehicleType: data.vehicleType || 'CAR',
      make: data.make,
      model: data.model,
      year: data.year,
      color: data.color,
      registrationNumber: data.registrationNumber,
      registrationState: data.registrationState,
      fuelType: data.fuelType,
      transmission: data.transmission,
    });

    return {
      id: vehicleId,
      vehicleType: (data.vehicleType || 'CAR') as any,
      make: data.make,
      model: data.model,
      year: data.year,
      color: data.color,
      registrationNumber: data.registrationNumber,
      registrationState: data.registrationState,
      fuelType: data.fuelType,
      transmission: data.transmission,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  }

  async getCustomerVehicles(ownerId: string): Promise<VehicleDTO[]> {
    const records = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.ownerId, ownerId));

    return records.map((record) => ({
      id: record.id,
      vehicleType: (record.vehicleType || 'CAR') as any,
      make: record.make,
      model: record.model,
      year: record.year,
      color: record.color,
      registrationNumber: record.registrationNumber,
      registrationState: record.registrationState,
      fuelType: record.fuelType,
      transmission: record.transmission,
      isActive: record.isActive,
      createdAt: record.createdAt.toISOString(),
    }));
  }

  async updateVehicle(ownerId: string, vehicleId: string, data: Partial<AddVehicleDTO>): Promise<VehicleDTO> {
    const records = await db
      .select()
      .from(vehicles)
      .where(and(eq(vehicles.id, vehicleId), eq(vehicles.ownerId, ownerId)))
      .limit(1);
    if (records.length === 0) throw new NotFoundError('Vehicle not found');

    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (data.vehicleType !== undefined) updateData.vehicleType = data.vehicleType;
    if (data.make !== undefined) updateData.make = data.make;
    if (data.model !== undefined) updateData.model = data.model;
    if (data.year !== undefined) updateData.year = data.year;
    if (data.color !== undefined) updateData.color = data.color;
    if (data.registrationNumber !== undefined) updateData.registrationNumber = data.registrationNumber;
    if (data.registrationState !== undefined) updateData.registrationState = data.registrationState;
    if (data.fuelType !== undefined) updateData.fuelType = data.fuelType;
    if (data.transmission !== undefined) updateData.transmission = data.transmission;

    await db.update(vehicles).set(updateData).where(eq(vehicles.id, vehicleId));

    const updated = (await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1))[0];
    return {
      id: updated.id,
      vehicleType: (updated.vehicleType || 'CAR') as any,
      make: updated.make,
      model: updated.model,
      year: updated.year,
      color: updated.color,
      registrationNumber: updated.registrationNumber,
      registrationState: updated.registrationState,
      fuelType: updated.fuelType,
      transmission: updated.transmission,
      isActive: updated.isActive,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async deleteVehicle(ownerId: string, vehicleId: string): Promise<void> {
    const records = await db
      .select()
      .from(vehicles)
      .where(and(eq(vehicles.id, vehicleId), eq(vehicles.ownerId, ownerId)))
      .limit(1);
    if (records.length === 0) throw new NotFoundError('Vehicle not found');

    // Soft delete — keep history for past trips
    await db.update(vehicles).set({ isActive: false, updatedAt: new Date() }).where(eq(vehicles.id, vehicleId));
  }
}
