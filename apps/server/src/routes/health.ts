import { Router } from 'express';
import type { Router as ExpressRouter, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { redis } from '../lib/redis.js';
import { metricsRegistry } from '../lib/metrics.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.js';

const router: ExpressRouter = Router();

/** GET /health — public health check for load balancers and uptime monitors */
router.get('/health', async (_req: Request, res: Response): Promise<void> => {
  try {
    // Quick DB ping
    await prisma.$queryRaw`SELECT 1`;
    const redisPing = await redis.ping();

    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'up',
        redis: redisPing === 'PONG' ? 'up' : 'degraded',
      },
    });
  } catch (err) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

/** GET /metrics — Prometheus scrape endpoint (requires auth in production) */
router.get(
  '/metrics',
  requireAuth,
  requireAdmin,
  async (_req: Request, res: Response): Promise<void> => {
    res.set('Content-Type', metricsRegistry.contentType);
    res.end(await metricsRegistry.metrics());
  },
);

export default router;
