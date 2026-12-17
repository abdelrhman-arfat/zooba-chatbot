import { NextResponse } from "next/server";
import { pingDatabase } from "@/lib/db/client";
import { pingRedis } from "@/lib/queue/connection";
import { pingQdrant } from "@/lib/vector/qdrant";

export const dynamic = "force-dynamic";

interface ServiceProbe {
  ok: boolean;
  latencyMs: number;
  error?: string;
}

const HEALTH_TIMEOUT_MS = 2000;

async function probeService(fn: () => Promise<void>): Promise<ServiceProbe> {
  const start = Date.now();
  try {
    await fn();
    return { ok: true, latencyMs: Date.now() - start };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { ok: false, latencyMs: Date.now() - start, error: message };
  }
}

/**
 * Probes MongoDB, Redis, and Qdrant connectivity and returns 200 or 503.
 */
export async function GET(): Promise<NextResponse> {
  const [mongodb, redis, qdrant] = await Promise.all([
    probeService(() => pingDatabase(HEALTH_TIMEOUT_MS)),
    probeService(() => pingRedis(HEALTH_TIMEOUT_MS)),
    probeService(() => pingQdrant(HEALTH_TIMEOUT_MS)),
  ]);

  const healthy = mongodb.ok && redis.ok && qdrant.ok;
  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      services: { mongodb, redis, qdrant },
    },
    { status: healthy ? 200 : 503 }
  );
}
