import { db } from '../db/index.js';
import { users, userRoles, roles } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { NotFoundError } from '../common/errors.js';

export class UserService {
  async getProfile(userId: string) {
    const records = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (records.length === 0) throw new NotFoundError('User not found');
    const user = records[0];

    const roleRecords = await db
      .select({ name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId));

    return {
      id: user.id,
      email: user.email,
      phone: user.phone ?? null,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl ?? null,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      roles: roleRecords.map((r) => r.name),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  async updateProfile(userId: string, data: { firstName?: string; lastName?: string; phone?: string; avatarUrl?: string }) {
    const records = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (records.length === 0) throw new NotFoundError('User not found');

    await db
      .update(users)
      .set({
        ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
        ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl || null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return this.getProfile(userId);
  }
}
