import { Redis } from "@upstash/redis";

export class CacheConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CacheConfigError";
  }
}

function getRedisEnv(): { url: string; token: string } {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    throw new CacheConfigError(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set",
    );
  }

  return { url, token };
}

let redisSingleton: Redis | null = null;

/** Lazily configured Upstash Redis client (REST). */
export function getRedisClient(): Redis {
  if (!redisSingleton) {
    const { url, token } = getRedisEnv();
    redisSingleton = new Redis({ url, token });
  }
  return redisSingleton;
}

/** Returns null when env is missing (e.g. local stub) instead of throwing. */
export function tryGetRedisClient(): Redis | null {
  try {
    return getRedisClient();
  } catch {
    return null;
  }
}