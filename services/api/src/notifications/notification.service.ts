import { db } from '../db/index.js';
import { notifications } from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import crypto from 'crypto';
import type { Notification } from '@driverelay/shared';

export class NotificationService {
  async create(input: {
    userId: string;
    title: string;
    body: string;
    type: string;
    referenceId?: string;
    referenceType?: string;
  }): Promise<void> {
    await db.insert(notifications).values({
      id: crypto.randomUUID(),
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type,
      referenceId: input.referenceId,
      referenceType: input.referenceType,
    });
  }

  async list(userId: string): Promise<Notification[]> {
    const records = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(100);

    return records.map((r) => ({
      id: r.id,
      userId: r.userId,
      title: r.title,
      body: r.body,
      type: r.type,
      referenceId: r.referenceId ?? undefined,
      referenceType: r.referenceType ?? undefined,
      isRead: r.isRead,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async unreadCount(userId: string): Promise<number> {
    const records = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return records.length;
  }

  async markRead(userId: string, notificationId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
  }

  async markAllRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  }
}

export const notificationService = new NotificationService();
