/* One-off: create the platform_settings table (additive, IF NOT EXISTS). */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { db } = require('../services/api/dist/db/index.js');
const { sql } = require('drizzle-orm');

async function main() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS \`platform_settings\` (
      \`key\` varchar(64) NOT NULL,
      \`value\` varchar(255) NOT NULL,
      \`updated_by\` varchar(36),
      \`updated_at\` timestamp NOT NULL DEFAULT (now()),
      CONSTRAINT \`platform_settings_key\` PRIMARY KEY(\`key\`)
    )
  `);
  const rows = await db.execute(sql`SHOW TABLES LIKE 'platform_settings'`);
  console.log('platform_settings table ready:', JSON.stringify(rows));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
