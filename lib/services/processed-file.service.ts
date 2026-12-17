import { createHash } from "node:crypto";
import { connectDatabase } from "@/lib/db/client";
import {
  ProcessedFileModel,
  type ProcessedFilePurpose,
} from "@/lib/db/models/processed-file.model";

export interface SerializedProcessedFile {
  id: string;
  workspaceId: string;
  purpose: ProcessedFilePurpose;
  fileHash: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  itemCount?: number;
  createdAt: string;
}

/**
 * Computes a deterministic SHA-256 hex digest for an uploaded file buffer.
 */
export function computeFileHash(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

/**
 * Looks up whether a file with the given SHA-256 hash was already processed for a workspace & purpose.
 */
export async function findProcessedFile(
  workspaceId: string,
  purpose: ProcessedFilePurpose,
  fileHash: string
): Promise<SerializedProcessedFile | null> {
  await connectDatabase();
  const doc = await ProcessedFileModel.findOne({
    workspaceId,
    purpose,
    fileHash: fileHash.toLowerCase(),
  }).lean();

  if (!doc) {
    return null;
  }

  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    purpose: doc.purpose,
    fileHash: doc.fileHash,
    fileName: doc.fileName,
    fileSize: doc.fileSize,
    mimeType: doc.mimeType,
    itemCount: doc.itemCount,
    createdAt: doc.createdAt.toISOString(),
  };
}

/**
 * Records a processed file hash so subsequent uploads of the identical file can be ignored.
 */
export async function recordProcessedFile(input: {
  workspaceId: string;
  purpose: ProcessedFilePurpose;
  fileHash: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  itemCount?: number;
}): Promise<SerializedProcessedFile> {
  await connectDatabase();
  const normalizedHash = input.fileHash.toLowerCase();

  const doc = await ProcessedFileModel.findOneAndUpdate(
    {
      workspaceId: input.workspaceId,
      purpose: input.purpose,
      fileHash: normalizedHash,
    },
    {
      $setOnInsert: {
        workspaceId: input.workspaceId,
        purpose: input.purpose,
        fileHash: normalizedHash,
        fileName: input.fileName,
        fileSize: input.fileSize,
        mimeType: input.mimeType,
        itemCount: input.itemCount,
      },
    },
    { upsert: true, new: true }
  ).lean();

  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    purpose: doc.purpose,
    fileHash: doc.fileHash,
    fileName: doc.fileName,
    fileSize: doc.fileSize,
    mimeType: doc.mimeType,
    itemCount: doc.itemCount,
    createdAt: doc.createdAt.toISOString(),
  };
}
