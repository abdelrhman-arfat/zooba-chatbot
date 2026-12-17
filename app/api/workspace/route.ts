import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getOrCreateDefaultWorkspace,
  updateWorkspaceName,
} from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(80, "Workspace name must be 80 characters or less"),
});

function serializeWorkspace(workspace: {
  _id: unknown;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: String(workspace._id),
    name: workspace.name,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

/**
 * Returns the active workspace, provisioning "My Workspace" on first access.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const workspace = await getOrCreateDefaultWorkspace();
    return NextResponse.json({ workspace: serializeWorkspace(workspace) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load workspace";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Updates the active workspace name.
 */
export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = updateWorkspaceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const current = await getOrCreateDefaultWorkspace();
    const updated = await updateWorkspaceName(String(current._id), parsed.data.name);

    if (!updated) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    return NextResponse.json({ workspace: serializeWorkspace(updated) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update workspace";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
