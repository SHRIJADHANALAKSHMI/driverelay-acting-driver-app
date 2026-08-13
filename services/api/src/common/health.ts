import { Router } from 'express';

export const healthRouter = Router();

const startTime = Date.now();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'driverelay-api',
    version: '0.1.0',
    uptime: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
  });
});

healthRouter.get('/live', (_req, res) => {
  res.json({ status: 'ok' });
});

healthRouter.get('/ready', (_req, res) => {
  // TODO: Check TiDB connection, AI service, storage
  res.json({
    status: 'ok',
    checks: {
      database: 'ok',
      storage: 'ok',
      ai: 'ok',
    },
  });
});
