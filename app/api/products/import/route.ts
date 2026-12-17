import { NextResponse } from "next/server";
import { z } from "zod";
import { createCategory, listCategories } from "@/lib/services/category.service";
import { createProduct } from "@/lib/services/product.service";
import {
  findProcessedFile,
  recordProcessedFile,
} from "@/lib/services/processed-file.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { productInputSchema } from "@/types/domain/product.schema";

export const dynamic = "force-dynamic";

const importItemSchema = productInputSchema.extend({
  categoryName: z.string().trim().max(100).optional(),
});

const importPayloadSchema = z.object({
  products: z
    .array(importItemSchema)
    .min(1, "Select at least one product to import")
    .max(500, "Cannot import more than 500 products at once"),
  fileHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "Invalid file hash")
    .optional(),
  fileName: z.string().trim().max(255).optional(),
  fileSize: z.number().int().nonnegative().optional(),
  mimeType: z.string().trim().max(150).optional(),
});

/**
 * POST /api/products/import
 * Imports validated extracted products into MongoDB and enqueues Qdrant embeddings.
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

    if (parsed.data.fileHash) {
      const existingFile = await findProcessedFile(
        workspaceId,
        "product_import",
        parsed.data.fileHash
      );
      if (existingFile) {
        return NextResponse.json(
          {
            ignored: true,
            alreadyProcessed: true,
            createdCount: 0,
            failedCount: 0,
            errors: [],
            previousFileName: existingFile.fileName,
            processedAt: existingFile.createdAt,
          },
          { status: 200 }
        );
      }
    }

    const existingCategories = await listCategories(workspaceId);
    const categoryByName = new Map<string, string>(
      existingCategories.map((c) => [c.name.trim().toLowerCase(), c.id])
    );

    let createdCount = 0;
    const errors: Array<{ index: number; name: string; error: string }> = [];

    for (let i = 0; i < parsed.data.products.length; i += 1) {
      const item = parsed.data.products[i];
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

        const { categoryName: _ignored, ...productInput } = item;
        void _ignored;
        await createProduct(workspaceId, {
          ...productInput,
          ...(categoryId ? { categoryId } : {}),
        });
        createdCount += 1;
      } catch (err) {
        errors.push({
          index: i,
          name: item.name,
          error: err instanceof Error ? err.message : "Failed to import product",
        });
      }
    }

    if (createdCount > 0 && parsed.data.fileHash) {
      await recordProcessedFile({
        workspaceId,
        purpose: "product_import",
        fileHash: parsed.data.fileHash,
        fileName: parsed.data.fileName ?? "imported-file",
        fileSize: parsed.data.fileSize,
        mimeType: parsed.data.mimeType,
        itemCount: createdCount,
      });
    }

    return NextResponse.json(
      {
        ignored: false,
        alreadyProcessed: false,
        createdCount,
        failedCount: errors.length,
        errors,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to import products";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
