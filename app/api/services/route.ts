import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createService,
  listServices,
} from "@/lib/services/service-catalog.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";
import { serviceInputSchema } from "@/types/domain/service.schema";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().optional(),
  pricingType: z.enum(["FIXED", "STARTING_FROM", "CUSTOM_QUOTE"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

/**
 * GET /api/services
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = listQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
      categoryId: searchParams.get("categoryId") || undefined,
      pricingType: searchParams.get("pricingType") || undefined,
      status: searchParams.get("status") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const result = await listServices({
      workspaceId: String(workspace._id),
      ...parsed.data,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list services";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/services
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = serviceInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const workspace = await getOrCreateDefaultWorkspace();
    const service = await createService(String(workspace._id), parsed.data);
    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create service";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
