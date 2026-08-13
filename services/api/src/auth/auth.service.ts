import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../db/index.js';
import { users, userRoles, roles, drivers } from '../db/schema.js';
import { eq, or } from 'drizzle-orm';
import { config } from '../config/env.js';
import { ConflictError, UnauthorizedError, NotFoundError } from '../common/errors.js';
import type { RegisterCustomerDTO, RegisterDriverDTO, LoginDTO, AuthResponse } from '@driverelay/shared';
import crypto from 'crypto';

export class AuthService {
  private generateAccessToken(payload: any): string {
    return jwt.sign(payload, config.auth.jwtSecret, {
      expiresIn: config.auth.accessTokenExpiresIn,
    });
  }

  private generateRefreshToken(payload: any): string {
    return jwt.sign(payload, config.auth.jwtRefreshSecret, {
      expiresIn: config.auth.refreshTokenExpiresIn,
    });
  }

  private async getOrCreateRole(roleName: string): Promise<string> {
    const existingRole = await db.select().from(roles).where(eq(roles.name, roleName)).limit(1);
    if (existingRole.length > 0) {
      return existingRole[0].id;
    }
    const roleId = crypto.randomUUID();
    await db.insert(roles).values({
      id: roleId,
      name: roleName,
      description: `${roleName} role`,
    });
    return roleId;
  }

  async registerCustomer(data: RegisterCustomerDTO): Promise<AuthResponse> {
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existingUser.length > 0) {
      throw new ConflictError('Email already in use.');
    }

    const userId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(data.password, 12);

    const customerRoleId = await this.getOrCreateRole('CUSTOMER');

    await db.transaction(async (tx) => {
      await tx.insert(users).values({
        id: userId,
        email: data.email,
        phone: data.phone,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
      });

      await tx.insert(userRoles).values({
        id: crypto.randomUUID(),
        userId,
        roleId: customerRoleId,
      });
    });

    const userPayload = {
      id: userId,
      email: data.email,
      roles: ['CUSTOMER'],
    };

    const accessToken = this.generateAccessToken(userPayload);

    return {
      user: {
        id: userId,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        roles: ['CUSTOMER'],
      },
      accessToken,
    };
  }

  async registerDriver(data: RegisterDriverDTO): Promise<AuthResponse> {
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existingUser.length > 0) {
      throw new ConflictError('Email already in use.');
    }

    const userId = crypto.randomUUID();
    const driverId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(data.password, 12);

    const driverRoleId = await this.getOrCreateRole('DRIVER');

    await db.transaction(async (tx) => {
      await tx.insert(users).values({
        id: userId,
        email: data.email,
        phone: data.phone,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
      });

      await tx.insert(userRoles).values({
        id: crypto.randomUUID(),
        userId,
        roleId: driverRoleId,
      });

      await tx.insert(drivers).values({
        id: driverId,
        userId,
        status: 'PENDING_VERIFICATION',
      });
    });

    const userPayload = {
      id: userId,
      email: data.email,
      roles: ['DRIVER'],
    };

    const accessToken = this.generateAccessToken(userPayload);

    return {
      user: {
        id: userId,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        roles: ['DRIVER'],
      },
      accessToken,
    };
  }

  async login(data: LoginDTO): Promise<AuthResponse> {
    const userResult = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
    
    if (userResult.length === 0) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const user = userResult[0];

    const isValidPassword = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const userRoleRecords = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, user.id));

    const roleNames = userRoleRecords.map((r) => r.name);

    const userPayload = {
      id: user.id,
      email: user.email,
      roles: roleNames,
    };

    const accessToken = this.generateAccessToken(userPayload);

    await db.update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, user.id));

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: roleNames,
      },
      accessToken,
    };
  }
}
