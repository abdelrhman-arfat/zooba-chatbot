import { NextResponse } from "next/server";
import {
  createCategory,
  listCategories,
} from "@/lib/services/category.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { categoryInputSchema } from "@/types/domain/product.schema";

export const dynamic = "force-dynamic";

/**
 * GET /api/categories
 * Lists all flat categories for the active workspace.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const workspace = await getOrCreateDefaultWorkspace();
    const items = await listCategories(String(workspace._id));
    return NextResponse.json({ items });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list categories";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/categories
 * Creates a new category in the active workspace.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = categoryInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const category = await createCategory(String(workspace._id), parsed.data);
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create category";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
