import { randomUUID } from "node:crypto";
import path from "node:path";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/client";
import {
  ProcessingJobModel,
  type ProcessingJobStage,
  type ProcessingJobStatus,
} from "@/lib/db/models/processing-job.model";
import {
  SourceModel,
  type SourceDocument,
  type SourceProcessingStage,
  type SourceStatus,
  type SourceType,
} from "@/lib/db/models/source.model";
import { clampPagination } from "@/lib/db/pagination";
import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  EXTENSION_TO_MIME,
  MAX_UPLOAD_FILE_BYTES,
} from "@/lib/ingestion/constants";
import type { SupportedSourceExtension } from "@/lib/ingestion/types";
import {
  enqueueSourceDeleteVectors,
  enqueueSourceProcess,
} from "@/lib/queue/jobs/source.jobs";
import { validateExternalUrl } from "@/lib/security/ssrf-guard";
import { computeFileHash } from "@/lib/services/processed-file.service";
import { getFileStorage } from "@/lib/storage/local-storage";
import { deleteKnowledgeBySource } from "@/lib/vector/knowledge-vectors";

export class SourceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SourceValidationError";
  }
}

export interface SerializedSource {
  id: string;
  workspaceId: string;
  type: SourceType;
  name: string;
  url?: string;
  filePath?: string;
  mimeType?: string;
  status: SourceStatus;
  processingStage?: SourceProcessingStage;
  processingError?: string;
  chunkCount: number;
  totalChunks: number;
  processedChunks: number;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedProcessingJob {
  id: string;
  sourceId: string;
  type: string;
  status: ProcessingJobStatus;
  stage?: ProcessingJobStage;
  totalChunks: number;
  processedChunks: number;
  attempts: number;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export function serializeSource(doc: SourceDocument): SerializedSource {
  const totalChunks = doc.totalChunks ?? doc.chunkCount ?? 0;
  const processedChunks =
    doc.processedChunks ?? (doc.status === "READY" ? doc.chunkCount ?? 0 : 0);

  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    type: doc.type,
    name: doc.name,
    ...(doc.url ? { url: doc.url } : {}),
    ...(doc.filePath ? { filePath: doc.filePath } : {}),
    ...(doc.mimeType ? { mimeType: doc.mimeType } : {}),
    status: doc.status,
    ...(doc.processingStage ? { processingStage: doc.processingStage } : {}),
    ...(doc.processingError ? { processingError: doc.processingError } : {}),
    chunkCount: doc.chunkCount,
    totalChunks,
    processedChunks,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function resolveFileMimeType(fileName: string, providedMime?: string): string {
  const ext = path.extname(fileName).toLowerCase() as SupportedSourceExtension;
  if (ALLOWED_FILE_EXTENSIONS.includes(ext)) {
    return EXTENSION_TO_MIME[ext];
  }

  const normalized = providedMime?.split(";")[0].trim().toLowerCase() ?? "";
  if (ALLOWED_MIME_TYPES.has(normalized)) {
    return normalized;
  }

  throw new SourceValidationError(
    `Unsupported file type. Allowed types: ${ALLOWED_FILE_EXTENSIONS.join(", ")}.`
  );
}

/**
 * Validates and persists an uploaded file, then enqueues asynchronous ingestion.
 */
export async function createFileSource(input: {
  workspaceId: string;
  fileName: string;
  mimeType?: string;
  buffer: Buffer;
}): Promise<SerializedSource> {
  if (!input.fileName.trim()) {
    throw new SourceValidationError("File name is required.");
  }

  if (input.buffer.byteLength === 0) {
    throw new SourceValidationError("Uploaded file is empty.");
  }

  if (input.buffer.byteLength > MAX_UPLOAD_FILE_BYTES) {
    throw new SourceValidationError(
      `File exceeds maximum allowed size of ${Math.round(MAX_UPLOAD_FILE_BYTES / (1024 * 1024))} MB.`
    );
  }

  const mimeType = resolveFileMimeType(input.fileName, input.mimeType);
  const fileHash = computeFileHash(input.buffer);

  await connectDatabase();

  const existing = await SourceModel.findOne({
    workspaceId: input.workspaceId,
    fileHash,
    status: { $nin: ["DELETED", "FAILED"] },
  });
  if (existing) {
    return serializeSource(existing);
  }

  const safeBaseName = path.basename(input.fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
  const storageKey = `${input.workspaceId}/${randomUUID()}-${safeBaseName}`;

  await getFileStorage().save(storageKey, input.buffer);

  const source = await SourceModel.create({
    workspaceId: input.workspaceId,
    type: "file",
    name: path.basename(input.fileName),
    filePath: storageKey,
    fileHash,
    mimeType,
    status: "PENDING",
    processingStage: "QUEUED",
    chunkCount: 0,
    totalChunks: 0,
    processedChunks: 0,
  });

  const job = await ProcessingJobModel.create({
    workspaceId: input.workspaceId,
    sourceId: source._id,
    type: "source.process",
    status: "PENDING",
    stage: "QUEUED",
    totalChunks: 0,
    processedChunks: 0,
    attempts: 0,
  });

  await enqueueSourceProcess({
    workspaceId: input.workspaceId,
    sourceId: String(source._id),
    processingJobId: String(job._id),
  });

  source.status = "QUEUED";
  await source.save();

  return serializeSource(source);
}

/**
 * Validates an external URL against SSRF rules, creates a source record, and enqueues ingestion.
 */
export async function createUrlSource(input: {
  workspaceId: string;
  url: string;
  name?: string;
}): Promise<SerializedSource> {
  const validatedUrl = await validateExternalUrl(input.url, {
    enforcePrivateIpBlock: false,
  });
  const displayName =
    input.name?.trim() ||
    `${validatedUrl.hostname}${validatedUrl.pathname === "/" ? "" : validatedUrl.pathname}`;

  await connectDatabase();

  const source = await SourceModel.create({
    workspaceId: input.workspaceId,
    type: "url",
    name: displayName.slice(0, 200),
    url: validatedUrl.toString(),
    mimeType: "text/html",
    status: "PENDING",
    processingStage: "QUEUED",
    chunkCount: 0,
    totalChunks: 0,
    processedChunks: 0,
  });

  const job = await ProcessingJobModel.create({
    workspaceId: input.workspaceId,
    sourceId: source._id,
    type: "source.process",
    status: "PENDING",
    stage: "QUEUED",
    totalChunks: 0,
    processedChunks: 0,
    attempts: 0,
  });

  await enqueueSourceProcess({
    workspaceId: input.workspaceId,
    sourceId: String(source._id),
    processingJobId: String(job._id),
  });

  source.status = "QUEUED";
  await source.save();

  return serializeSource(source);
}

/**
 * Lists paginated knowledge sources for a workspace with optional search, type, and status filters.
 */
export async function listSources(input: {
  workspaceId: string;
  search?: string;
  type?: SourceType;
  status?: SourceStatus;
  page?: number;
  limit?: number;
}): Promise<{
  items: SerializedSource[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await connectDatabase();

  const { page, limit, skip } = clampPagination(input.page, input.limit);
  const filter: Record<string, unknown> = {
    workspaceId: input.workspaceId,
  };

  if (input.status) {
    filter.status = input.status;
  } else {
    filter.status = { $ne: "DELETED" };
  }

  if (input.type) {
    filter.type = input.type;
  }

  if (input.search?.trim()) {
    const escaped = input.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { url: { $regex: escaped, $options: "i" } },
    ];
  }

  const [docs, total] = await Promise.all([
    SourceModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    SourceModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeSource),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Returns a single source and its recent processing job history.
 */
export async function getSourceById(
  workspaceId: string,
  sourceId: string
): Promise<{
  source: SerializedSource;
  jobs: SerializedProcessingJob[];
} | null> {
  if (!mongoose.Types.ObjectId.isValid(sourceId)) {
    return null;
  }

  await connectDatabase();
  const source = await SourceModel.findOne({
    _id: sourceId,
    workspaceId,
    status: { $ne: "DELETED" },
  });

  if (!source) {
    return null;
  }

  const jobs = await ProcessingJobModel.find({
    workspaceId,
    sourceId: source._id,
  })
    .sort({ createdAt: -1 })
    .limit(10);

  return {
    source: serializeSource(source),
    jobs: jobs.map((job) => ({
      id: String(job._id),
      sourceId: String(job.sourceId),
      type: job.type,
      status: job.status,
      ...(job.stage ? { stage: job.stage } : {}),
      totalChunks: job.totalChunks ?? 0,
      processedChunks: job.processedChunks ?? 0,
      attempts: job.attempts,
      ...(job.error ? { error: job.error } : {}),
      ...(job.startedAt ? { startedAt: job.startedAt.toISOString() } : {}),
      ...(job.completedAt ? { completedAt: job.completedAt.toISOString() } : {}),
      createdAt: job.createdAt.toISOString(),
    })),
  };
}

/**
 * Deletes existing Qdrant vectors for a source, resets chunkCount, and re-enqueues ingestion.
 */
export async function reprocessSource(
  workspaceId: string,
  sourceId: string
): Promise<SerializedSource | null> {
  if (!mongoose.Types.ObjectId.isValid(sourceId)) {
    return null;
  }

  await connectDatabase();
  const source = await SourceModel.findOne({
    _id: sourceId,
    workspaceId,
    status: { $ne: "DELETED" },
  });

  if (!source) {
    return null;
  }

  await deleteKnowledgeBySource(workspaceId, sourceId);

  source.chunkCount = 0;
  source.totalChunks = 0;
  source.processedChunks = 0;
  source.processingStage = "QUEUED";
  source.processingError = undefined;
  source.status = "QUEUED";
  await source.save();

  const job = await ProcessingJobModel.create({
    workspaceId,
    sourceId: source._id,
    type: "source.process",
    status: "PENDING",
    stage: "QUEUED",
    totalChunks: 0,
    processedChunks: 0,
    attempts: 0,
  });

  await enqueueSourceProcess({
    workspaceId,
    sourceId: String(source._id),
    processingJobId: String(job._id),
  });

  return serializeSource(source);
}

/**
 * Marks a source DELETED and enqueues asynchronous vector & file cleanup.
 */
export async function deleteSource(
  workspaceId: string,
  sourceId: string
): Promise<SerializedSource | null> {
  if (!mongoose.Types.ObjectId.isValid(sourceId)) {
    return null;
  }

  await connectDatabase();
  const source = await SourceModel.findOneAndUpdate(
    {
      _id: sourceId,
      workspaceId,
      status: { $ne: "DELETED" },
    },
    { $set: { status: "DELETED" } },
    { new: true }
  );

  if (!source) {
    return null;
  }

  await enqueueSourceDeleteVectors({
    workspaceId,
    sourceId: String(source._id),
    ...(source.filePath ? { filePath: source.filePath } : {}),
  });

  return serializeSource(source);
}
