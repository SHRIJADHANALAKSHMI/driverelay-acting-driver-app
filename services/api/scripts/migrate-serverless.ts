/**
 * One-off serverless migration runner for TiDB Cloud.
 *
 * drizzle-kit migrate speaks raw MySQL TCP (port 4000), which serverless
 * clusters do not expose. The runtime uses @tidbcloud/serverless over HTTPS,
 * so this runner applies the generated SQL through the same driver.
 *
 * Idempotent: every step is tracked in __applied_migrations and skipped when
 * already recorded; duplicate-table errors are tolerated in case the cluster
 * already carries part of the schema.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../src/db/index.js';
import { sql } from 'drizzle-orm';

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, '..', 'drizzle');

const PLATFORM_SETTINGS_DDL = `
CREATE TABLE IF NOT EXISTS \`platform_settings\` (
  \`key\` varchar(64) NOT NULL,
  \`value\` varchar(255) NOT NULL,
  \`updated_by\` varchar(36),
  \`updated_at\` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT \`platform_settings_key\` PRIMARY KEY(\`key\`)
)`;

interface Step {
  tag: string;
  statements: string[];
}

const steps: Step[] = [
  { tag: '0000_noisy_kat_farrell', statements: loadSql('0000_noisy_kat_farrell.sql') },
  { tag: '0001_blushing_victor_mancha', statements: loadSql('0001_blushing_victor_mancha.sql') },
  { tag: '0002_push_tokens', statements: loadSql('0002_push_tokens.sql') },
  { tag: 'platform_settings', statements: splitStatements(PLATFORM_SETTINGS_DDL) },
];

function loadSql(file: string): string[] {
  return splitStatements(readFileSync(join(migrationsDir, file), 'utf8'));
}

function splitStatements(raw: string): string[] {
  return raw
    .split('--> statement-breakpoint')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/^--\s*$/.test(part))
    // TiDB does not support literal defaults on JSON columns. Drizzle supplies
    // those values on insert, so dropping the DDL default is safe.
    .map((part) => part.replace(/\s+DEFAULT\s*\(?\s*'(\[|\{)[^']*'\s*\)?/gi, ''));
}

function isAlreadyExists(err: unknown): boolean {
  const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return message.includes('already exists') || message.includes('duplicate') || message.includes('1050') || message.includes('1060');
}

async function main(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS \`__applied_migrations\` (
    \`tag\` varchar(128) NOT NULL,
    \`applied_at\` timestamp NOT NULL DEFAULT (now()),
    CONSTRAINT \`__applied_migrations_tag\` PRIMARY KEY(\`tag\`)
  )`);

  const appliedRaw = await db.execute<{ tag: string }>(sql`SELECT \`tag\` FROM \`__applied_migrations\``);
  const applied = new Set<string>(
    ((appliedRaw as unknown as { rows?: Array<{ tag: string }> }).rows ?? (appliedRaw as unknown as Array<{ tag: string }>) ?? []).map((r) => r.tag),
  );

  for (const step of steps) {
    if (applied.has(step.tag)) {
      console.log(`skip  ${step.tag} (already applied)`);
      continue;
    }
    console.log(`apply ${step.tag} (${step.statements.length} statements)`);
    for (const statement of step.statements) {
      try {
        await db.execute(sql.raw(statement));
      } catch (err) {
        if (isAlreadyExists(err)) {
          console.log(`  tolerated duplicate-object error in ${step.tag}`);
          continue;
        }
        throw err;
      }
    }
    await db.execute(sql`INSERT INTO \`__applied_migrations\` (\`tag\`) VALUES (${step.tag})`);
  }

  const tables = await db.execute(sql`SHOW TABLES`);
  const rows = (tables as unknown as { rows?: unknown[] }).rows ?? (tables as unknown as unknown[]);
  console.log(`done. table count: ${rows.length}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
