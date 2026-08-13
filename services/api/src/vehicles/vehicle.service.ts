import { db } from '../db/index.js';
import { vehicles } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import type { AddVehicleDTO, VehicleDTO } from '@driverelay/shared';

export class VehicleService {
  async addVehicle(ownerId: string, data: AddVehicleDTO): Promise<VehicleDTO> {
    const vehicleId = crypto.randomUUID();

    await db.insert(vehicles).values({
      id: vehicleId,
      ownerId,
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
}
