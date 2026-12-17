import { connectDatabase } from "@/lib/db/client";
import { WorkspaceModel, type WorkspaceDocument } from "@/lib/db/models/workspace.model";

const DEFAULT_WORKSPACE_NAME = "My Workspace";

/**
 * Returns the existing workspace or atomically provisions the default "My Workspace".
 */
export async function getOrCreateDefaultWorkspace(): Promise<WorkspaceDocument> {
  await connectDatabase();

  const workspace = await WorkspaceModel.findOneAndUpdate(
    {},
    { $setOnInsert: { name: DEFAULT_WORKSPACE_NAME } },
    {
      upsert: true,
      new: true,
      sort: { createdAt: 1 },
    }
  );

  if (!workspace) {
    throw new Error("Failed to provision default workspace");
  }
  return workspace;
}

/**
 * Updates the display name of an existing workspace.
 */
export async function updateWorkspaceName(
  workspaceId: string,
  name: string
): Promise<WorkspaceDocument | null> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Workspace name cannot be empty");
  }

  await connectDatabase();
  return WorkspaceModel.findByIdAndUpdate(
    workspaceId,
    { $set: { name: trimmed } },
    { new: true }
  );
}
