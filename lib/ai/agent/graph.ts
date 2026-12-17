import {
  AIMessage,
  ToolMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import { END, START, StateGraph } from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import {
  createAgentModelNode,
  safetyAndScopeNode,
  validateInputNode,
} from "@/lib/ai/agent/nodes";
import { AgentState, type AgentGraphState } from "@/lib/ai/agent/state";
import { createWorkspaceTools } from "@/lib/ai/tools";
import type { ToolContext } from "@/lib/ai/tools/context";
import type { IMessageSource } from "@/lib/db/models/message.model";

function routeAfterGuard(state: AgentGraphState): string {
  return state.guardrailBlocked ? END : "next";
}

/**
 * Builds and compiles the LangGraph StateGraph bound to a trusted server-side ToolContext.
 */
export function buildAndCompileAgentGraph(context: ToolContext) {
  const tools = createWorkspaceTools(context);
  const toolNode = new ToolNode(tools);

  const workflow = new StateGraph(AgentState)
    .addNode("validateInput", validateInputNode)
    .addNode("safetyAndScope", safetyAndScopeNode)
    .addNode("agentModel", createAgentModelNode(tools))
    .addNode("tools", toolNode)
    .addEdge(START, "validateInput")
    .addConditionalEdges("validateInput", routeAfterGuard, {
      [END]: END,
      next: "safetyAndScope",
    })
    .addConditionalEdges("safetyAndScope", routeAfterGuard, {
      [END]: END,
      next: "agentModel",
    })
    .addConditionalEdges("agentModel", toolsCondition, {
      tools: "tools",
      [END]: END,
    })
    .addEdge("tools", "agentModel");

  return workflow.compile();
}

/**
 * Extracts unique knowledge-base citations and tool-call metadata from LangGraph output messages.
 */
export function extractSourcesAndToolCalls(
  messages: BaseMessage[],
  startIndex: number
): {
  sources: IMessageSource[];
  toolCalls: Record<string, unknown>[];
} {
  const newMessages = messages.slice(startIndex);
  const toolCalls: Record<string, unknown>[] = [];
  const sourceMap = new Map<string, IMessageSource>();

  for (const msg of newMessages) {
    if (msg instanceof AIMessage && msg.tool_calls?.length) {
      for (const tc of msg.tool_calls) {
        toolCalls.push({ name: tc.name, args: tc.args });
      }
    }
    if (msg instanceof ToolMessage && msg.name === "searchKnowledgeBase") {
      try {
        const parsed = JSON.parse(String(msg.content)) as {
          citations?: IMessageSource[];
        };
        for (const c of parsed.citations ?? []) {
          const key = `${c.sourceId ?? c.sourceName}:${c.pageNumber ?? ""}:${c.originalUrl ?? ""}`;
          if (!sourceMap.has(key)) {
            sourceMap.set(key, c);
          }
        }
      } catch {
        // Ignore non-JSON tool payloads
      }
    }
  }

  return { sources: Array.from(sourceMap.values()), toolCalls };
}
