import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type ProcessingJobStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "FAILED";
export type ProcessingJobStage =
  | "QUEUED"
  | "EXTRACTING"
  | "CHUNKING"
  | "EMBEDDING"
  | "COMPLETED"
  | "FAILED";

export interface IProcessingJob {
  workspaceId: Types.ObjectId;
  sourceId: Types.ObjectId;
  type: string;
  status: ProcessingJobStatus;
  stage?: ProcessingJobStage;
  totalChunks: number;
  processedChunks: number;
  attempts: number;
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProcessingJobDocument extends IProcessingJob, Document {}

const processingJobSchema = new Schema<ProcessingJobDocument>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    sourceId: { type: Schema.Types.ObjectId, ref: "Source", required: true },
    type: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["PENDING", "ACTIVE", "COMPLETED", "FAILED"],
      default: "PENDING",
      required: true,
    },
    stage: {
      type: String,
      enum: ["QUEUED", "EXTRACTING", "CHUNKING", "EMBEDDING", "COMPLETED", "FAILED"],
      default: "QUEUED",
    },
    totalChunks: { type: Number, default: 0 },
    processedChunks: { type: Number, default: 0 },
    attempts: { type: Number, default: 0 },
    error: { type: String },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true, collection: "processing_jobs" }
);

processingJobSchema.index({ workspaceId: 1, sourceId: 1, createdAt: -1 });

export const ProcessingJobModel: Model<ProcessingJobDocument> =
  models.ProcessingJob || model<ProcessingJobDocument>("ProcessingJob", processingJobSchema);
