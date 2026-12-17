import { Schema, model, models, type Document, type Model, type Types } from "mongoose";

export type ProcessedFilePurpose = "product_import" | "knowledge_source";

export interface IProcessedFile {
  workspaceId: Types.ObjectId;
  purpose: ProcessedFilePurpose;
  fileHash: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  itemCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProcessedFileDocument extends IProcessedFile, Document {}

const processedFileSchema = new Schema<ProcessedFileDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ["product_import", "knowledge_source"],
      required: true,
    },
    fileHash: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      min: 0,
    },
    mimeType: {
      type: String,
      trim: true,
    },
    itemCount: {
      type: Number,
      min: 0,
    },
  },
  { timestamps: true, collection: "processed_files" }
);

processedFileSchema.index(
  { workspaceId: 1, purpose: 1, fileHash: 1 },
  { unique: true }
);

export const ProcessedFileModel: Model<ProcessedFileDocument> =
  models.ProcessedFile || model<ProcessedFileDocument>("ProcessedFile", processedFileSchema);
