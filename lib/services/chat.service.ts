import { AIMessage, HumanMessage, type BaseMessage } from "@langchain/core/messages";
import mongoose from "mongoose";
import {
  buildAndCompileAgentGraph,
  extractSourcesAndToolCalls,
} from "@/lib/ai/agent/graph";
import { connectDatabase } from "@/lib/db/client";
import {
  ChatSessionModel,
  type ChatSessionDocument,
  type ChatSessionStatus,
} from "@/lib/db/models/chat-session.model";
import {
  MessageModel,
  type IMessageSource,
  type MessageDocument,
  type MessageRole,
} from "@/lib/db/models/message.model";
import {
  transitionOrderDraft,
  type OrderDraft,
  type OrderDraftAction,
} from "@/lib/ai/agent/order-flow";

export interface SerializedChatSession {
  id: string;
  workspaceId: string;
  status: ChatSessionStatus;
  rejectionCount: number;
  title: string;
  messageCount: number;
  orderDraft?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedChatMessage {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  toolCalls: Record<string, unknown>[];
  sources: IMessageSource[];
  createdAt: string;
}

function serializeSession(
  doc: ChatSessionDocument,
  title = "New conversation",
  messageCount = 0
): SerializedChatSession {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    status: doc.status,
    rejectionCount: doc.rejectionCount,
    title,
    messageCount,
    ...(doc.orderDraft ? { orderDraft: doc.orderDraft } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function serializeMessage(doc: MessageDocument): SerializedChatMessage {
  return {
    id: String(doc._id),
    sessionId: String(doc.sessionId),
    role: doc.role,
    content: doc.content,
    toolCalls: doc.toolCalls ?? [],
    sources: (doc.sources ?? []).map((s) => ({
      ...(s.sourceId ? { sourceId: s.sourceId } : {}),
      sourceName: s.sourceName,
      ...(s.pageNumber !== undefined ? { pageNumber: s.pageNumber } : {}),
      ...(s.originalUrl ? { originalUrl: s.originalUrl } : {}),
    })),
    createdAt: doc.createdAt.toISOString(),
  };
}

/**
 * Creates a new ACTIVE chat session in the workspace.
 */
export async function createChatSession(
  workspaceId: string
): Promise<SerializedChatSession> {
  await connectDatabase();
  const doc = await ChatSessionModel.create({
    workspaceId,
    status: "ACTIVE",
    rejectionCount: 0,
  });
  return serializeSession(doc);
}

/**
 * Archives or unarchives a workspace-scoped chat session.
 */
export async function archiveChatSession(
  workspaceId: string,
  sessionId: string,
  archived = true
): Promise<SerializedChatSession | null> {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return null;
  }
  await connectDatabase();
  const session = await ChatSessionModel.findOne({ _id: sessionId, workspaceId });
  if (!session) {
    return null;
  }
  if (session.status !== "DISABLED") {
    session.status = archived ? "ARCHIVED" : "ACTIVE";
    await session.save();
  }
  return serializeSession(session);
}

/**
 * Lists recent chat sessions for a workspace with a derived title and message count.
 */
export async function listChatSessions(
  workspaceId: string,
  limit = 30,
  includeArchived = false
): Promise<SerializedChatSession[]> {
  await connectDatabase();
  const sessions = await ChatSessionModel.find(
    includeArchived
      ? { workspaceId }
      : { workspaceId, status: { $ne: "ARCHIVED" as const } }
  )
    .sort({ updatedAt: -1 })
    .limit(Math.min(Math.max(1, limit), 50));

  if (sessions.length === 0) {
    return [];
  }

  const sessionIds = sessions.map((s) => s._id);
  const stats = await MessageModel.aggregate<{
    _id: mongoose.Types.ObjectId;
    count: number;
    firstUserContent?: string;
  }>([
    { $match: { sessionId: { $in: sessionIds } } },
    { $sort: { createdAt: 1 } },
    {
      $group: {
        _id: "$sessionId",
        count: { $sum: 1 },
        firstUserContent: {
          $first: {
            $cond: [{ $eq: ["$role", "user"] }, "$content", "$$REMOVE"],
          },
        },
      },
    },
  ]);

  const statMap = new Map(stats.map((st) => [String(st._id), st]));
  return sessions.map((s) => {
    const st = statMap.get(String(s._id));
    const rawTitle = st?.firstUserContent?.trim() || "New conversation";
    const title = rawTitle.length > 52 ? `${rawTitle.slice(0, 52)}...` : rawTitle;
    return serializeSession(s, title, st?.count ?? 0);
  });
}

/**
 * Loads a single workspace-scoped session and its ordered message history.
 */
export async function getChatSessionWithMessages(
  workspaceId: string,
  sessionId: string
): Promise<{
  session: SerializedChatSession;
  messages: SerializedChatMessage[];
} | null> {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return null;
  }

  await connectDatabase();
  const session = await ChatSessionModel.findOne({ _id: sessionId, workspaceId });
  if (!session) {
    return null;
  }

  const docs = await MessageModel.find({ sessionId }).sort({ createdAt: 1 });
  const firstUser = docs.find((m) => m.role === "user")?.content?.trim();
  const title = firstUser
    ? firstUser.length > 52
      ? `${firstUser.slice(0, 52)}...`
      : firstUser
    : "New conversation";

  return {
    session: serializeSession(session, title, docs.length),
    messages: docs.map(serializeMessage),
  };
}

/**
 * Returns the current orderDraft stored on a chat session.
 */
export async function getSessionOrderDraft(
  workspaceId: string,
  sessionId: string
): Promise<OrderDraft> {
  await connectDatabase();
  const session = await ChatSessionModel.findOne({ _id: sessionId, workspaceId });
  return (session?.orderDraft as OrderDraft | undefined) ?? {};
}

/**
 * Merges customer/item fields into chat_sessions.orderDraft and computes missing fields.
 */
export async function updateSessionOrderDraft(
  workspaceId: string,
  sessionId: string,
  patch: Partial<OrderDraft>,
  action?: OrderDraftAction
): Promise<{ orderDraft: OrderDraft; missingFields: string[] }> {
  await connectDatabase();
  const session = await ChatSessionModel.findOne({ _id: sessionId, workspaceId });
  if (!session) {
    throw new Error("Chat session not found");
  }

  const current = (session.orderDraft as OrderDraft | undefined) ?? {};
  const result = transitionOrderDraft(current, patch, action);

  session.orderDraft = result.orderDraft as unknown as Record<string, unknown>;
  await session.save();

  return result;
}

/**
 * Marks the session orderDraft as CREATED after idempotent order persistence.
 */
export async function markSessionOrderCreated(
  workspaceId: string,
  sessionId: string,
  orderNumber: string
): Promise<void> {
  await connectDatabase();
  const session = await ChatSessionModel.findOne({ _id: sessionId, workspaceId });
  if (!session) {
    return;
  }
  const current = (session.orderDraft as OrderDraft | undefined) ?? {};
  const result = transitionOrderDraft(current, { orderNumber }, "created");
  session.orderDraft = result.orderDraft as unknown as Record<string, unknown>;
  await session.save();
}

function toLangChainHistory(docs: MessageDocument[]): BaseMessage[] {
  return docs
    .filter((d) => d.role === "user" || d.role === "assistant")
    .map((d) =>
      d.role === "user" ? new HumanMessage(d.content) : new AIMessage(d.content)
    );
}

/**
 * Persists a user message, runs the LangGraph agent, and persists the assistant response.
 */
export async function sendUserMessageAndRunAgent(input: {
  workspaceId: string;
  sessionId?: string;
  content: string;
}): Promise<{
  sessionId: string;
  status: ChatSessionStatus;
  message: SerializedChatMessage;
  sources: IMessageSource[];
  toolCalls: Record<string, unknown>[];
}> {
  await connectDatabase();

  let session =
    input.sessionId && mongoose.Types.ObjectId.isValid(input.sessionId)
      ? await ChatSessionModel.findOne({
          _id: input.sessionId,
          workspaceId: input.workspaceId,
        })
      : null;

  if (!session) {
    session = await ChatSessionModel.create({
      workspaceId: input.workspaceId,
      status: "ACTIVE",
      rejectionCount: 0,
    });
  }

  const chatSessionId = String(session._id);
  const recentDocs = await MessageModel.find({ sessionId: chatSessionId })
    .sort({ createdAt: -1 })
    .limit(20);
  const history = toLangChainHistory(recentDocs.reverse());

  await MessageModel.create({
    sessionId: chatSessionId,
    role: "user",
    content: input.content.trim(),
    toolCalls: [],
    sources: [],
  });

  const graph = buildAndCompileAgentGraph({
    workspaceId: input.workspaceId,
    chatSessionId,
    customerId: session.customerId ? String(session.customerId) : undefined,
  });

  const initialMessages = [...history, new HumanMessage(input.content.trim())];
  const result = await graph.invoke({
    workspaceId: input.workspaceId,
    chatSessionId,
    sessionStatus: session.status,
    userMessage: input.content.trim(),
    messages: initialMessages,
  });

  const { sources, toolCalls } = extractSourcesAndToolCalls(
    result.messages,
    initialMessages.length
  );

  const assistantDoc = await MessageModel.create({
    sessionId: chatSessionId,
    role: "assistant",
    content: result.finalReply || "I am ready to help.",
    toolCalls,
    sources,
  });

  const refreshed = await ChatSessionModel.findById(chatSessionId).select("status");
  return {
    sessionId: chatSessionId,
    status: refreshed?.status ?? session.status,
    message: serializeMessage(assistantDoc),
    sources,
    toolCalls,
  };
}
