import { Redis } from 'ioredis';
import { logger } from './logger.js';

const redisUrl = process.env['UPSTASH_REDIS_URL'];
const redisToken = process.env['UPSTASH_REDIS_TOKEN'];

if (!redisUrl) {
  throw new Error('UPSTASH_REDIS_URL environment variable is required');
}

// Build connection options — Upstash requires TLS and token auth
const connectionOptions = redisToken
  ? {
      tls: { rejectUnauthorized: false },
      password: redisToken,
    }
  : {};

export const redis = new Redis(redisUrl, {
  ...connectionOptions,
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    if (times > 5) {
      logger.error('Redis max retries reached, giving up');
      return null;
    }
    const delay = Math.min(times * 500, 3000);
    return delay;
  },
  lazyConnect: false,
});

redis.on('connect', () => {
  logger.info('Redis connected');
});

redis.on('error', (err: Error) => {
  logger.error('Redis connection error', { error: err.message });
});

redis.on('close', () => {
  logger.warn('Redis connection closed');
});

// ─── Presence TTL (seconds) ──────────────────────────────────────────────────
export const PRESENCE_TTL = 60; // 60 seconds — heartbeat must refresh

// ─── Presence Helpers ────────────────────────────────────────────────────────
export const presenceKey = (userId: string): string => `presence:${userId}`;
export const typingKey = (conversationId: string): string => `typing:${conversationId}`;
export const sessionKey = (userId: string): string => `sessions:${userId}`;
