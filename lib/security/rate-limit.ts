import Redis from "ioredis";
import { getServerEnv } from "@/lib/config/env";

const WINDOW_SECONDS = 60;
const KEY_LIMIT_PER_WINDOW = 60;
const SESSION_LIMIT_PER_WINDOW = 20;

let sharedRedisClient: Redis | null = null;

function getRateLimitRedisClient(): Redis {
  if (!sharedRedisClient) {
    const { REDIS_URL } = getServerEnv();
    sharedRedisClient = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
  }
  return sharedRedisClient;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

async function consumeWindowToken(
  client: Redis,
  redisKey: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const count = await client.incr(redisKey);
  if (count === 1) {
    await client.expire(redisKey, windowSeconds);
  }
  const ttl = await client.ttl(redisKey);
  const resetInSeconds = ttl > 0 ? ttl : windowSeconds;
  const remaining = Math.max(0, limit - count);

  return {
    allowed: count <= limit,
    remaining,
    resetInSeconds,
  };
}

/**
 * Enforces Redis-backed fixed-window rate limits per API key and optionally per chat session.
 */
export async function enforcePublicRateLimit(
  keyId: string,
  sessionId?: string
): Promise<RateLimitResult> {
  const client = getRateLimitRedisClient();
  if (client.status === "wait") {
    await client.connect();
  }

  const keyResult = await consumeWindowToken(
    client,
    `rl:pub:key:${keyId}`,
    KEY_LIMIT_PER_WINDOW,
    WINDOW_SECONDS
  );
  if (!keyResult.allowed) {
    return keyResult;
  }

  if (sessionId) {
    const sessionResult = await consumeWindowToken(
      client,
      `rl:pub:sess:${sessionId}`,
      SESSION_LIMIT_PER_WINDOW,
      WINDOW_SECONDS
    );
    if (!sessionResult.allowed) {
      return sessionResult;
    }
    return {
      allowed: true,
      remaining: Math.min(keyResult.remaining, sessionResult.remaining),
      resetInSeconds: Math.max(keyResult.resetInSeconds, sessionResult.resetInSeconds),
    };
  }

  return keyResult;
}
