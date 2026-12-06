import { tryGetRedisClient } from "@server/cache/redis";

const WINDOW_SECONDS = 60 * 60;
const LIMIT_ANONYMOUS = 10;
const LIMIT_SIGNED_IN = 40;

export type AnalyzeRateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; message: string; retryAfterSeconds: number };

export async function checkAnalyzeRateLimit(
  clientKey: string,
  signedIn: boolean,
): Promise<AnalyzeRateLimitResult> {
  const redis = tryGetRedisClient();
  const limit = signedIn ? LIMIT_SIGNED_IN : LIMIT_ANONYMOUS;

  if (!redis) {
    return { allowed: true, remaining: limit };
  }

  const bucket = `repoviz:analyze:${clientKey}`;
  const count = await redis.incr(bucket);
  if (count === 1) {
    await redis.expire(bucket, WINDOW_SECONDS);
  }

  const ttl = await redis.ttl(bucket);
  const remaining = Math.max(0, limit - count);

  if (count > limit) {
    return {
      allowed: false,
      message: signedIn
        ? `You've reached the hourly analysis limit (${limit}). Try again in about ${Math.max(1, ttl)} seconds.`
        : `Anonymous users can run ${limit} analyses per hour. Sign in with GitHub for a higher limit, or try again in about ${Math.max(1, ttl)} seconds.`,
      retryAfterSeconds: Math.max(1, ttl),
    };
  }

  return { allowed: true, remaining };
}