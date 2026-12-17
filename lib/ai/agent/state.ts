import type { BaseMessage } from "@langchain/core/messages";
import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import type { ChatSessionStatus } from "@/lib/db/models/chat-session.model";

export const AgentState = Annotation.Root({
  workspaceId: Annotation<string>,
  chatSessionId: Annotation<string>,
  sessionStatus: Annotation<ChatSessionStatus>,
  userMessage: Annotation<string>,
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  guardrailBlocked: Annotation<boolean>({
    reducer: (_prev, next) => next,
    default: () => false,
  }),
  finalReply: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),
});

export type AgentGraphState = typeof AgentState.State;
