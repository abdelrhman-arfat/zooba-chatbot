import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { searchServicesBySemantics } from "@/lib/services/service-catalog.service";

export function createSearchServicesTool(ctx: ToolContext) {
  return tool(
    async ({ query, categoryId }) => {
      const services = await searchServicesBySemantics(ctx.workspaceId, query, {
        categoryId,
        limit: 6,
      });
      return JSON.stringify({ services });
    },
    {
      name: "searchServices",
      description:
        "Search active services in the workspace catalog (e.g., printing, contracting, consulting) with live pricing types.",
      schema: z.object({
        query: z.string().min(1),
        categoryId: z.string().optional(),
      }),
    }
  );
}
