import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { wrapUntrustedContext } from "@/lib/ai/guardrails/injection-guard";
import type { ToolContext } from "@/lib/ai/tools/context";
import { searchKnowledgeChunks } from "@/lib/vector/knowledge-vectors";

export function createSearchKnowledgeBaseTool(ctx: ToolContext) {
  return tool(
    async ({ query, limit }) => {
      const hits = await searchKnowledgeChunks(ctx.workspaceId, query, limit ?? 5);
      const citations = hits.map((h) => ({
        sourceId: h.sourceId,
        sourceName: h.sourceName,
        ...(h.pageNumber !== undefined ? { pageNumber: h.pageNumber } : {}),
        ...(h.originalUrl ? { originalUrl: h.originalUrl } : {}),
      }));
      return JSON.stringify({
        context: wrapUntrustedContext(hits),
        citations,
      });
    },
    {
      name: "searchKnowledgeBase",
      description:
        "Search the workspace knowledge base (guides, FAQs, policies, specs) and return grounded passages with source citations.",
      schema: z.object({
        query: z.string().min(1),
        limit: z.number().int().min(1).max(10).optional(),
      }),
    }
  );
}
