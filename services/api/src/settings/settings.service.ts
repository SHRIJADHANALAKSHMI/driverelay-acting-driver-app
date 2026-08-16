import { db } from '../db/index.js';
import { platformSettings } from '../db/schema.js';
import { eq } from 'drizzle-orm';

/** Operational knobs the admin console exposes. */
export interface PlatformSettings {
  baseRatePerKm: number;
  minTripPrice: number;
  dispatchWindowMinutes: number;
  maxDispatchCandidates: number;
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  baseRatePerKm: 12, // ₹ per km
  minTripPrice: 150, // ₹ minimum fare
  dispatchWindowMinutes: 5, // offer window before timeout
  maxDispatchCandidates: 3, // drivers notified per booking
};

const NUMERIC_KEYS = [
  'baseRatePerKm',
  'minTripPrice',
  'dispatchWindowMinutes',
  'maxDispatchCandidates',
] as const;

export class SettingsService {
  /** Read all settings from the DB, merged over the compiled-in defaults. */
  async getSettings(): Promise<PlatformSettings> {
    try {
      const rows = await db.select().from(platformSettings);
      const overrides: Partial<PlatformSettings> = {};
      for (const row of rows) {
        if ((NUMERIC_KEYS as readonly string[]).includes(row.key)) {
          const num = Number(row.value);
          if (Number.isFinite(num) && num > 0) {
            (overrides as Record<string, number>)[row.key] = num;
          }
        }
      }
      return { ...DEFAULT_SETTINGS, ...overrides };
    } catch {
      // Settings table may not be migrated yet — degrade to defaults.
      return { ...DEFAULT_SETTINGS };
    }
  }

  /** Read a single numeric setting with a fallback default. */
  async getNumber(key: keyof PlatformSettings, fallback: number): Promise<number> {
    const settings = await this.getSettings();
    const value = settings[key];
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  /** Upsert the given settings as an admin. */
  async updateSettings(adminUserId: string, updates: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const now = new Date();
    for (const [key, value] of Object.entries(updates)) {
      if (!(NUMERIC_KEYS as readonly string[]).includes(key)) continue;
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0) continue;
      await db
        .insert(platformSettings)
        .values({
          key,
          value: String(num),
          updatedBy: adminUserId,
          updatedAt: now,
        })
        .onDuplicateKeyUpdate({ set: { value: String(num), updatedBy: adminUserId, updatedAt: now } });
    }
    return this.getSettings();
  }
}

export const settingsService = new SettingsService();
