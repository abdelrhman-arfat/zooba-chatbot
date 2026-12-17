import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type SourceType = "file" | "url";
export type SourceStatus = "PENDING" | "QUEUED" | "PROCESSING" | "READY" | "FAILED" | "DELETED";
export type SourceProcessingStage =
  | "QUEUED"
  | "EXTRACTING"
  | "CHUNKING"
  | "EMBEDDING"
  | "COMPLETED"
  | "FAILED";

export interface ISource {
  workspaceId: Types.ObjectId;
  type: SourceType;
  name: string;
  url?: string;
  filePath?: string;
  fileHash?: string;
  mimeType?: string;
  status: SourceStatus;
  processingStage?: SourceProcessingStage;
  processingError?: string;
  chunkCount: number;
  totalChunks: number;
  processedChunks: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SourceDocument extends ISource, Document {}

const sourceSchema = new Schema<SourceDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    type: { type: String, enum: ["file", "url"], required: true },
    name: { type: String, required: true, trim: true },
    url: { type: String, trim: true },
    filePath: { type: String, trim: true },
    fileHash: { type: String, trim: true, lowercase: true },
    mimeType: { type: String, trim: true },
    status: {
      type: String,
      enum: ["PENDING", "QUEUED", "PROCESSING", "READY", "FAILED", "DELETED"],
      default: "PENDING",
      required: true,
    },
    processingStage: {
      type: String,
      enum: ["QUEUED", "EXTRACTING", "CHUNKING", "EMBEDDING", "COMPLETED", "FAILED"],
      default: "QUEUED",
    },
    processingError: { type: String },
    chunkCount: { type: Number, default: 0 },
    totalChunks: { type: Number, default: 0 },
    processedChunks: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "sources" }
);

sourceSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });
sourceSchema.index({ workspaceId: 1, fileHash: 1 });

export const SourceModel: Model<SourceDocument> =
  models.Source || model<SourceDocument>("Source", sourceSchema);
