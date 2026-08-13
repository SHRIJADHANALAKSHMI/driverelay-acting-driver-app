import { drizzle } from 'drizzle-orm/tidb-serverless';
import { connect } from '@tidbcloud/serverless';
import { config } from '../config/env.js';
import * as schema from './schema.js';

const client = connect({
  host: config.tidb.host,
  username: config.tidb.user,
  password: config.tidb.password,
  database: config.tidb.database,
});

export const db = drizzle(client, { schema, logger: config.nodeEnv === 'development' });

export type Database = typeof db;
