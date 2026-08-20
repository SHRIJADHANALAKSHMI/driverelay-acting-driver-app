import { db } from '../db/index.js';
import { notifications, pushTokens } from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';
import crypto from 'crypto';
import type { Notification } from '@driverelay/shared';
import { emitUserNotification } from '../socket.js';

export class NotificationService {
  async create(input: {
    userId: string;
    title: string;
    body: string;
    type: string;
    referenceId?: string;
    referenceType?: string;
    dispatchId?: string;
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
    emitUserNotification(input.userId, {
      type: input.type,
      title: input.title,
      body: input.body,
      referenceId: input.referenceId,
      dispatchId: input.dispatchId,
    });
    void this.sendPush(input.userId, { title: input.title, body: input.body, data: { type: input.type, referenceId: input.referenceId, dispatchId: input.dispatchId } });
  }

  async registerPushToken(userId: string, token: string, platform: string): Promise<void> {
    const existing = await db.select().from(pushTokens).where(eq(pushTokens.token, token)).limit(1);
    if (existing.length > 0) { await db.update(pushTokens).set({ userId, platform, updatedAt: new Date() }).where(eq(pushTokens.token, token)); return; }
    await db.insert(pushTokens).values({ id: crypto.randomUUID(), userId, token, platform });
  }

  private async sendPush(userId: string, message: { title: string; body: string; data: Record<string, unknown> }) {
    try {
      const tokens = await db.select({ token: pushTokens.token }).from(pushTokens).where(eq(pushTokens.userId, userId));
      if (!tokens.length) return;
      await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tokens.map(({ token }) => ({ to: token, title: message.title, body: message.body, sound: 'default', categoryId: 'DRIVER_DISPATCH_OFFER', channelId: 'driver-dispatch', data: message.data }))) }); } catch { /* persisted notification remains authoritative */ }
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
