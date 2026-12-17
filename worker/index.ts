import { Worker, type Job } from "bullmq";
import { getServerEnv } from "@/lib/config/env";
import { connectDatabase, disconnectDatabase } from "@/lib/db/client";
import { getRedisConnectionOptions } from "@/lib/queue/connection";
import { ALL_QUEUE_NAMES, QUEUE_NAMES, type QueueName } from "@/lib/queue/queues";
import { ensureAllQdrantCollections } from "@/lib/vector/qdrant";
import { processOrderWebhookJob } from "@/worker/processors/order-webhook";
import { processProductDeleteVectorJob } from "@/worker/processors/product-delete-vector";
import { processProductEmbedJob } from "@/worker/processors/product-embed";
import { processServiceDeleteVectorJob } from "@/worker/processors/service-delete-vector";
import { processServiceEmbedJob } from "@/worker/processors/service-embed";
import { processSourceDeleteVectorsJob } from "@/worker/processors/source-delete-vectors";
import { processSourceJob } from "@/worker/processors/source-process";
import { processSupportNotificationJob } from "@/worker/processors/support-notification";

export type JobProcessor = (job: Job) => Promise<unknown>;

const processors = new Map<QueueName, JobProcessor>();

/**
 * Registers a processor for a specific queue (used by feature phases).
 */
export function registerQueueProcessor(queueName: QueueName, handler: JobProcessor): void {
  processors.set(queueName, handler);
}

async function handleJob(queueName: QueueName, job: Job): Promise<unknown> {
  const handler = processors.get(queueName);
  if (!handler) {
    console.log(`[worker] Received job ${job.id} on "${queueName}" (no processor registered yet)`);
    return { skipped: true };
  }
  return handler(job);
}

function createWorker(queueName: QueueName): Worker {
  const worker = new Worker(
    queueName,
    (job) => handleJob(queueName, job),
    { connection: getRedisConnectionOptions(), concurrency: 2 }
  );

  worker.on("failed", (job, err) => {
    console.error(`[worker] Job ${job?.id ?? "unknown"} on "${queueName}" failed:`, err.message);
  });

  return worker;
}

async function startWorker(): Promise<void> {
  getServerEnv();
  await connectDatabase();
  await ensureAllQdrantCollections();

  registerQueueProcessor(QUEUE_NAMES.SOURCE_PROCESS, processSourceJob);
  registerQueueProcessor(
    QUEUE_NAMES.SOURCE_DELETE_VECTORS,
    processSourceDeleteVectorsJob
  );
  registerQueueProcessor(QUEUE_NAMES.PRODUCT_EMBED, processProductEmbedJob);
  registerQueueProcessor(
    QUEUE_NAMES.PRODUCT_DELETE_VECTOR,
    processProductDeleteVectorJob
  );
  registerQueueProcessor(QUEUE_NAMES.SERVICE_EMBED, processServiceEmbedJob);
  registerQueueProcessor(
    QUEUE_NAMES.SERVICE_DELETE_VECTOR,
    processServiceDeleteVectorJob
  );
  registerQueueProcessor(QUEUE_NAMES.ORDER_WEBHOOK, processOrderWebhookJob);
  registerQueueProcessor(
    QUEUE_NAMES.SUPPORT_NOTIFICATION,
    processSupportNotificationJob
  );

  const workers = ALL_QUEUE_NAMES.map(createWorker);
  console.log(`[worker] Listening on ${workers.length} queues: ${ALL_QUEUE_NAMES.join(", ")}`);

  const shutdown = async (signal: string) => {
    console.log(`[worker] Received ${signal}, shutting down gracefully...`);
    await Promise.all(workers.map((w) => w.close()));
    await disconnectDatabase();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

startWorker().catch((error) => {
  console.error("[worker] Fatal startup error:", error);
  process.exit(1);
});
