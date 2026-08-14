import { db } from '../db/index.js';
import { supportTickets } from '../db/schema.js';
import { eq, desc, and } from 'drizzle-orm';
import crypto from 'crypto';
import { NotFoundError } from '../common/errors.js';
import type { SupportTicket } from '@driverelay/shared';

export class SupportService {
  async create(input: {
    userId: string;
    subject: string;
    description: string;
    bookingId?: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  }): Promise<SupportTicket> {
    const id = crypto.randomUUID();
    await db.insert(supportTickets).values({
      id,
      userId: input.userId,
      subject: input.subject,
      description: input.description,
      bookingId: input.bookingId ?? null,
      priority: input.priority ?? 'MEDIUM',
      status: 'OPEN',
    });
    return this.getById(input.userId, id);
  }

  async listForUser(userId: string): Promise<SupportTicket[]> {
    const records = await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, userId))
      .orderBy(desc(supportTickets.createdAt));
    return records.map(mapTicket);
  }

  async getById(userId: string, ticketId: string): Promise<SupportTicket> {
    const records = await db
      .select()
      .from(supportTickets)
      .where(and(eq(supportTickets.id, ticketId), eq(supportTickets.userId, userId)))
      .limit(1);
    if (records.length === 0) throw new NotFoundError('Support ticket not found');
    return mapTicket(records[0]);
  }
}

function mapTicket(r: typeof supportTickets.$inferSelect): SupportTicket {
  return {
    id: r.id,
    userId: r.userId,
    bookingId: r.bookingId ?? undefined,
    subject: r.subject,
    description: r.description,
    status: r.status,
    priority: r.priority,
    assignedTo: r.assignedTo ?? undefined,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}
