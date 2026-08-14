import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3001'),
  
  // Database (TiDB)
  TIDB_HOST: z.string().min(1),
  TIDB_PORT: z.string().default('4000'),
  TIDB_USER: z.string().min(1),
  TIDB_PASSWORD: z.string().min(1),
  TIDB_DATABASE: z.string().min(1),
  
  // Auth
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  
  // CORS
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  
  // Internal Services
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),

  // External APIs
  GOOGLE_MAPS_API_KEY: z.string().optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables:', parsedEnv.error.format());
  throw new Error('Invalid environment variables.');
}

export const config = {
  nodeEnv: parsedEnv.data.NODE_ENV,
  port: parseInt(parsedEnv.data.PORT, 10),
  tidb: {
    host: parsedEnv.data.TIDB_HOST,
    port: parseInt(parsedEnv.data.TIDB_PORT, 10),
    user: parsedEnv.data.TIDB_USER,
    password: parsedEnv.data.TIDB_PASSWORD,
    database: parsedEnv.data.TIDB_DATABASE,
  },
  auth: {
    jwtSecret: parsedEnv.data.JWT_SECRET,
    jwtRefreshSecret: parsedEnv.data.JWT_REFRESH_SECRET,
    accessTokenExpiresIn: '7d',
    refreshTokenExpiresIn: '30d',
  },
  cors: {
    origin: parsedEnv.data.CORS_ORIGIN,
  },
  services: {
    ai: parsedEnv.data.AI_SERVICE_URL,
  },
  googleMapsApiKey: parsedEnv.data.GOOGLE_MAPS_API_KEY,
} as const;

