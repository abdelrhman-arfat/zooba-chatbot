import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { searchProductsBySemantics } from "@/lib/services/product.service";

export function createSearchProductsTool(ctx: ToolContext) {
  return tool(
    async ({ query, categoryId }) => {
      const products = await searchProductsBySemantics(ctx.workspaceId, query, {
        categoryId,
        limit: 6,
      });
      return JSON.stringify({ products });
    },
    {
      name: "searchProducts",
      description:
        "Search active products in the workspace catalog by semantic query and optional categoryId, returning live prices and variants.",
      schema: z.object({
        query: z.string().min(1),
        categoryId: z.string().optional(),
      }),
    }
  );
}
