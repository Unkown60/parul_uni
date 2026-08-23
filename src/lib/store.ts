import { Redis } from '@upstash/redis';

let _redis: Redis | null = null;

export function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.KV_REST_API_URL!,
      token: process.env.KV_REST_API_TOKEN!,
    });
  }
  return _redis;
}

export const NOTICES_KEY = 'portal_notices';
export const SESSION_PREFIX = 'session:';
export const SESSION_TTL = 3600;
