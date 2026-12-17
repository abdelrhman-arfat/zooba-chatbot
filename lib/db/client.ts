import mongoose, { type Mongoose } from "mongoose";
import { getServerEnv } from "@/lib/config/env";

interface MongooseCache {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

function getCache(): MongooseCache {
  if (!globalThis.__mongooseCache) {
    globalThis.__mongooseCache = { conn: null, promise: null };
  }
  return globalThis.__mongooseCache;
}

/**
 * Connects to MongoDB using a hot-reload-safe global cache.
 */
export async function connectDatabase(): Promise<Mongoose> {
  const cache = getCache();
  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    const { MONGODB_URI } = getServerEnv();
    cache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    });
  }

  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}

/**
 * Disconnects from MongoDB and clears the connection cache.
 */
export async function disconnectDatabase(): Promise<void> {
  const cache = getCache();
  if (cache.conn) {
    await cache.conn.disconnect();
  }
  cache.conn = null;
  cache.promise = null;
}

/**
 * Probes MongoDB connectivity with an explicit timeout.
 */
export async function pingDatabase(timeoutMs = 2000): Promise<void> {
  const conn = await connectDatabase();
  const db = conn.connection.db;
  if (!db) {
    throw new Error("MongoDB connection has no active database handle");
  }

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`MongoDB ping timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  try {
    await Promise.race([db.admin().command({ ping: 1 }), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
