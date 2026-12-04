import { getRedis } from "./cache";

/**
 * Fixed-window limiter on Upstash Redis. Returns true when the request may proceed.
 * Without Redis configured it allows everything (same degrade-to-no-op rule as the cache).
 */
export async function allowRequest(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return true;

  try {
    const count = await redis.incr(`ratelimit:${key}`);
    if (count === 1) await redis.expire(`ratelimit:${key}`, windowSeconds);
    return count <= limit;
  } catch {
    return true; // non-fatal: never block a user because Redis is down
  }
}
