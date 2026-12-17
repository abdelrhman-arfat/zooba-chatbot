import { Schema, model, models, type Document, type Model } from "mongoose";

export interface IWorkspace {
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkspaceDocument extends IWorkspace, Document {}

const workspaceSchema = new Schema<WorkspaceDocument>(
  {
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: "workspaces" }
);

workspaceSchema.index({ createdAt: 1 });

export const WorkspaceModel: Model<WorkspaceDocument> =
  models.Workspace || model<WorkspaceDocument>("Workspace", workspaceSchema);
