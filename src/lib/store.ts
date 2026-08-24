import Redis from 'ioredis';

let _redis: Redis | null = null;

export function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.KV_REDIS_URL || '');
  }
  return _redis;
}

export const NOTICES_KEY = 'portal_notices';
export const SESSION_PREFIX = 'session:';
export const SESSION_TTL = 3600;
