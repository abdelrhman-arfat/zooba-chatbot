"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiAddLine,
  RiArchiveLine,
  RiChat3Line,
  RiInboxUnarchiveLine,
  RiSendPlane2Line,
  RiShieldCheckLine,
  RiToolsLine,
} from "@remixicon/react";
import { AgentMessage } from "@/components/application/agent-chat/agent-chat-message";
import { AgentThinking } from "@/components/application/agent-thinking/agent-thinking";
import { Badge } from "@/components/base/badges/badge";
import { Button } from "@/components/base/buttons/button";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import { CitationBadges } from "@/components/modules/chat/citation-badges";
import type {
  SerializedChatMessage,
  SerializedChatSession,
} from "@/lib/services/chat.service";
import { cx } from "@/utils/cx";

const STARTER_PROMPTS = [
  "What products or services do you offer?",
  "Check order status or payment link",
  "Search our knowledge base guides",
];

/**
 * Internal RAG Chat workspace backed by MongoDB chat_sessions, LangGraph, and Gemini.
 */
export function RagChatWorkspace() {
  const queryClient = useQueryClient();
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [draftInput, setDraftInput] = useState("");
  const transcriptFade = useScrollFade();
  const sidebarFade = useScrollFade();

  const { data: sessionsData } = useQuery({
    queryKey: ["chat-sessions", includeArchived],
    queryFn: async () => {
      const res = await axios.get<{ items: SerializedChatSession[] }>(
        `/api/chat/sessions?includeArchived=${includeArchived ? "true" : "false"}`
      );
      return res.data.items;
    },
  });

  const { data: sessionDetail, isLoading: isLoadingMessages } = useQuery({
    queryKey: ["chat-session", activeSessionId],
    enabled: Boolean(activeSessionId),
    queryFn: async () => {
      const res = await axios.get<{
        session: SerializedChatSession;
        messages: SerializedChatMessage[];
      }>(`/api/chat/sessions/${activeSessionId}`);
      return res.data;
    },
  });

  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post<{ session: SerializedChatSession }>(
        "/api/chat/sessions"
      );
      return res.data.session;
    },
    onSuccess: (session) => {
      setActiveSessionId(session.id);
      void queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
    },
    onError: () => {
      toast.error("Failed to create a new chat session");
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await axios.post<{
        sessionId: string;
        status: "ACTIVE" | "DISABLED";
        message: SerializedChatMessage;
      }>("/api/chat", {
        sessionId: activeSessionId ?? undefined,
        message,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setActiveSessionId(data.sessionId);
      setDraftInput("");
      void queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      void queryClient.invalidateQueries({
        queryKey: ["chat-session", data.sessionId],
      });
    },
    onError: (error) => {
      const msg = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to send message";
      toast.error(msg);
    },
  });

  const archiveSessionMutation = useMutation({
    mutationFn: async ({
      sessionId,
      archived,
    }: {
      sessionId: string;
      archived: boolean;
    }) => {
      const res = await axios.post<{ session: SerializedChatSession }>(
        `/api/chat/sessions/${sessionId}/archive`,
        { archived }
      );
      return res.data.session;
    },
    onSuccess: (session) => {
      toast.success(
        session.status === "ARCHIVED"
          ? "Session archived"
          : "Session restored from archive"
      );
      if (session.status === "ARCHIVED" && !includeArchived) {
        setActiveSessionId(null);
      }
      void queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      void queryClient.invalidateQueries({
        queryKey: ["chat-session", session.id],
      });
    },
    onError: () => {
      toast.error("Failed to update session archive state");
    },
  });

  const sessions = sessionsData ?? [];
  const messages = sessionDetail?.messages ?? [];
  const isDisabled = sessionDetail?.session.status === "DISABLED";
  const isArchived = sessionDetail?.session.status === "ARCHIVED";
  const isReadOnly = isDisabled || isArchived;

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = draftInput.trim();
    if (!trimmed || sendMessageMutation.isPending || isReadOnly) {
      return;
    }
    sendMessageMutation.mutate(trimmed);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[540px] gap-4">
      <aside className="hidden w-64 shrink-0 flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-3 md:flex">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-body-medium text-text-primary">Sessions</span>
          <div className="flex items-center gap-1">
            <Button
              size="xs"
              variant={includeArchived ? "primary" : "ghost"}
              leadingIcon={RiArchiveLine}
              aria-label="Toggle archived sessions"
              onClick={() => setIncludeArchived((prev) => !prev)}
            >
              {includeArchived ? "All" : "Archived"}
            </Button>
            <Button
              size="xs"
              variant="secondary"
              leadingIcon={RiAddLine}
              onClick={() => createSessionMutation.mutate()}
              disabled={createSessionMutation.isPending}
            >
              New
            </Button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            onScroll={sidebarFade.onScroll}
            className="h-full space-y-1 overflow-y-auto pe-1"
          >
            {sessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => setActiveSessionId(session.id)}
                className={cx(
                  "flex w-full flex-col gap-1 rounded-xl px-3 py-2 text-start transition-colors",
                  activeSessionId === session.id
                    ? "bg-background-secondary-default text-text-primary"
                    : "text-text-secondary hover:bg-background-secondary-hover"
                )}
              >
                <span className="truncate text-body-2-medium">{session.title}</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-caption-2-regular text-text-tertiary">
                    {session.messageCount} msgs
                  </span>
                  {session.status === "DISABLED" && (
                    <Badge color="neutral">Disabled</Badge>
                  )}
                  {session.status === "ARCHIVED" && (
                    <Badge color="neutral">Archived</Badge>
                  )}
                </div>
              </button>
            ))}
            {sessions.length === 0 && (
              <p className="px-2 py-6 text-center text-caption-1-regular text-text-tertiary">
                No conversations yet.
              </p>
            )}
          </div>
          <ScrollFade progress={sidebarFade.progress} />
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col rounded-3xl border border-border-button-default bg-background-primary-default">
        <header className="flex items-center justify-between border-b border-separator-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <RiChat3Line className="size-5 text-foreground-icon-secondary" />
            <div>
              <h1 className="text-title-3-semibold text-text-primary">
                Internal RAG Agent Chat
              </h1>
              <p className="text-caption-1-regular text-text-tertiary">
                Gemini 2.5 Flash · LangGraph · 15 Workspace Tools
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge color={isReadOnly ? "neutral" : "primary"}>
              {isDisabled
                ? "Session Disabled"
                : isArchived
                  ? "Session Archived"
                  : "Guardrails Active"}
            </Badge>
            {activeSessionId && sessionDetail?.session && !isDisabled && (
              <Button
                size="xs"
                variant="secondary"
                leadingIcon={isArchived ? RiInboxUnarchiveLine : RiArchiveLine}
                disabled={archiveSessionMutation.isPending}
                onClick={() =>
                  archiveSessionMutation.mutate({
                    sessionId: activeSessionId,
                    archived: !isArchived,
                  })
                }
              >
                {isArchived ? "Unarchive" : "Archive"}
              </Button>
            )}
            <Button
              size="xs"
              variant="secondary"
              leadingIcon={RiAddLine}
              onClick={() => setActiveSessionId(null)}
            >
              New Chat
            </Button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            onScroll={transcriptFade.onScroll}
            className="h-full space-y-5 overflow-y-auto px-5 py-5"
          >
            {!activeSessionId && messages.length === 0 && (
              <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-background-secondary-default text-foreground-icon-primary">
                  <RiShieldCheckLine className="size-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-headline-medium text-text-primary">
                    Test your workspace AI Agent
                  </h2>
                  <p className="text-body-regular text-text-secondary">
                    Ask knowledge-base questions with citations, search products or
                    services, place orders, or verify payment status.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessageMutation.mutate(prompt)}
                      className="rounded-full border border-border-button-default bg-background-secondary-default px-3.5 py-1.5 text-caption-1-medium text-text-secondary transition-colors hover:bg-background-secondary-hover hover:text-text-primary"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoadingMessages && (
              <p className="text-center text-body-regular text-text-tertiary">
                Loading conversation...
              </p>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className="space-y-1.5">
                <AgentMessage
                  role={msg.role}
                  text={
                    msg.role === "assistant"
                      ? msg.content
                          .replace(/^\s*\*\s+/gm, "- ")
                          .replace(/\*\*([^*]+)\*\*/g, "$1")
                          .replace(/\*([^*\n]+)\*/g, "$1")
                          .replace(/\*/g, "")
                      : msg.content
                  }
                  at={new Date(msg.createdAt).getTime()}
                />
                {msg.role === "assistant" && msg.toolCalls.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 px-1">
                    <RiToolsLine className="size-3.5 text-foreground-icon-tertiary" />
                    {msg.toolCalls.map((tc, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-background-secondary-default px-2 py-0.5 text-caption-2-medium text-text-tertiary"
                      >
                        {String(tc.name ?? "tool")}
                      </span>
                    ))}
                  </div>
                )}
                {msg.role === "assistant" && (
                  <CitationBadges sources={msg.sources} className="px-1" />
                )}
              </div>
            ))}

            {sendMessageMutation.isPending && (
              <div className="px-1">
                <AgentThinking
                  variant="wave"
                  label="Thinking & checking workspace tools"
                  showTimer
                />
              </div>
            )}
          </div>
          <ScrollFade progress={transcriptFade.progress} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-separator-border p-4"
        >
          {(isDisabled || isArchived) && (
            <p className="mb-2 text-caption-1-medium text-text-error-primary">
              {isDisabled
                ? "This session was disabled due to repeated off-topic or unsafe requests. Start a new chat to continue."
                : "This session is archived. Unarchive it or start a new chat to continue."}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={draftInput}
              onChange={(e) => setDraftInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isReadOnly || sendMessageMutation.isPending}
              placeholder="Ask about products, services, knowledge base, orders, or support..."
              className="min-h-[44px] flex-1 resize-none rounded-xl border border-border-button-default bg-background-secondary-default px-3.5 py-2.5 text-body-regular text-text-primary placeholder:text-text-placeholder focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:opacity-50"
            />
            <Button
              type="submit"
              variant="primary"
              leadingIcon={RiSendPlane2Line}
              disabled={
                !draftInput.trim() ||
                sendMessageMutation.isPending ||
                isReadOnly
              }
            >
              Send
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
