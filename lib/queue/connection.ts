import type { ConnectionOptions } from "bullmq";
import Redis from "ioredis";
import { getServerEnv } from "@/lib/config/env";

/**
 * Builds BullMQ-compatible IORedis connection options from REDIS_URL.
 */
export function getRedisConnectionOptions(): ConnectionOptions {
  const { REDIS_URL } = getServerEnv();
  const parsed = new URL(REDIS_URL);
  const dbPath = parsed.pathname.replace("/", "");
  const db = dbPath ? Number(dbPath) : undefined;

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: Number.isFinite(db) ? db : undefined,
    tls: parsed.protocol === "rediss:" ? {} : undefined,
    maxRetriesPerRequest: null,
  };
}

/**
 * Probes Redis connectivity with an explicit timeout.
 */
export async function pingRedis(timeoutMs = 2000): Promise<void> {
  const { REDIS_URL } = getServerEnv();
  const client = new Redis(REDIS_URL, {
    connectTimeout: timeoutMs,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
    retryStrategy: () => null,
  });

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Redis ping timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  try {
    await Promise.race([
      (async () => {
        await client.connect();
        const pong = await client.ping();
        if (pong !== "PONG") {
          throw new Error(`Unexpected Redis PING response: ${pong}`);
        }
      })(),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    client.disconnect();
  }
}
