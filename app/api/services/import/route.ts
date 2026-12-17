import { NextResponse } from "next/server";
import { z } from "zod";
import { createCategory, listCategories } from "@/lib/services/category.service";
import { createService } from "@/lib/services/service-catalog.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { serviceInputSchema } from "@/types/domain/service.schema";

export const dynamic = "force-dynamic";

const importItemSchema = serviceInputSchema.safeExtend({
  categoryName: z.string().trim().max(100).optional(),
});

const importPayloadSchema = z.object({
  services: z
    .array(importItemSchema)
    .min(1, "Select at least one service to import")
    .max(500, "Cannot import more than 500 services at once"),
});

/**
 * POST /api/services/import
 * Imports validated extracted services into MongoDB and enqueues Qdrant embeddings.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = importPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid import payload" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const workspaceId = String(workspace._id);

    const existingCategories = await listCategories(workspaceId);
    const categoryByName = new Map<string, string>(
      existingCategories.map((c) => [c.name.trim().toLowerCase(), c.id])
    );

    let createdCount = 0;
    const errors: Array<{ index: number; name: string; error: string }> = [];

    for (let i = 0; i < parsed.data.services.length; i += 1) {
      const item = parsed.data.services[i];
      try {
        let categoryId = item.categoryId;
        const catName = item.categoryName?.trim();
        if (!categoryId && catName) {
          const key = catName.toLowerCase();
          categoryId = categoryByName.get(key);
          if (!categoryId) {
            const createdCat = await createCategory(workspaceId, { name: catName });
            categoryId = createdCat.id;
            categoryByName.set(key, categoryId);
          }
        }

        const { categoryName: _ignored, ...serviceInput } = item;
        void _ignored;
        await createService(workspaceId, {
          ...serviceInput,
          ...(categoryId ? { categoryId } : {}),
        });
        createdCount += 1;
      } catch (err) {
        errors.push({
          index: i,
          name: item.name,
          error: err instanceof Error ? err.message : "Failed to import service",
        });
      }
    }

    return NextResponse.json(
      {
        createdCount,
        failedCount: errors.length,
        errors,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to import services";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
