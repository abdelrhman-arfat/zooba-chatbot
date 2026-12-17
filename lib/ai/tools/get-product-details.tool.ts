import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { getProductByIdOrSlug } from "@/lib/services/product.service";

export function createGetProductDetailsTool(ctx: ToolContext) {
  return tool(
    async ({ productIdOrSlug }) => {
      const product = await getProductByIdOrSlug(ctx.workspaceId, productIdOrSlug);
      return JSON.stringify(product ? { product } : { found: false });
    },
    {
      name: "getProductDetails",
      description:
        "Fetch live details, pricing, and variants for a single active product by ID or slug.",
      schema: z.object({
        productIdOrSlug: z.string().min(1),
      }),
    }
  );
}
