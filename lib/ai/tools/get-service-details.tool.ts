import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { ToolContext } from "@/lib/ai/tools/context";
import { getServiceByIdOrSlug } from "@/lib/services/service-catalog.service";

export function createGetServiceDetailsTool(ctx: ToolContext) {
  return tool(
    async ({ serviceIdOrSlug }) => {
      const service = await getServiceByIdOrSlug(ctx.workspaceId, serviceIdOrSlug);
      return JSON.stringify(service ? { service } : { found: false });
    },
    {
      name: "getServiceDetails",
      description:
        "Fetch full details for a single active service by ID or slug, including pricingType, basePrice, durationEstimate, deliverables, and requirements.",
      schema: z.object({
        serviceIdOrSlug: z.string().min(1),
      }),
    }
  );
}
