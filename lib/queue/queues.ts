import { Queue, type JobsOptions } from "bullmq";
import { getRedisConnectionOptions } from "@/lib/queue/connection";

export const QUEUE_NAMES = {
  SOURCE_PROCESS: "source.process",
  SOURCE_DELETE_VECTORS: "source.delete_vectors",
  PRODUCT_EMBED: "product.embed",
  PRODUCT_DELETE_VECTOR: "product.delete_vector",
  SERVICE_EMBED: "service.embed",
  SERVICE_DELETE_VECTOR: "service.delete_vector",
  ORDER_WEBHOOK: "order.webhook",
  SUPPORT_NOTIFICATION: "support.notification",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

export const ALL_QUEUE_NAMES: QueueName[] = Object.values(QUEUE_NAMES);

export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: {
    type: "exponential",
    delay: 2000,
  },
  removeOnComplete: 100,
  removeOnFail: 200,
};

declare global {
  var __bullmqQueues: Map<string, Queue> | undefined;
}

function getQueueRegistry(): Map<string, Queue> {
  if (!globalThis.__bullmqQueues) {
    globalThis.__bullmqQueues = new Map<string, Queue>();
  }
  return globalThis.__bullmqQueues;
}

/**
 * Returns a cached BullMQ Queue instance with default retry/backoff policies.
 */
export function getQueue<T = unknown>(name: QueueName): Queue<T> {
  const registry = getQueueRegistry();
  const existing = registry.get(name);
  if (existing) {
    return existing as Queue<T>;
  }

  const queue = new Queue<T>(name, {
    connection: getRedisConnectionOptions(),
    defaultJobOptions: DEFAULT_JOB_OPTIONS,
  });

  registry.set(name, queue);
  return queue;
}
