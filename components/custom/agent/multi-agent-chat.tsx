"use client";

import { useState } from "react";
import {
  RiArrowUpLine,
  RiGroupLine,
  RiRobot2Line,
  RiSparkling2Line,
} from "@remixicon/react";
import { AgentProgress, buildTasksForPrompt } from "@/components/application/agent-progress/agent-progress";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";

interface AgentPersona {
  id: string;
  name: string;
  role: string;
  initials: string;
  model: string;
  status: "online" | "busy";
}

interface MultiAgentMsg {
  id: string;
  senderId: string;
  senderName: string;
  initials: string;
  isUser?: boolean;
  text: string;
}

const AGENTS: AgentPersona[] = [
  { id: "architect", name: "Nova", role: "System Architect", initials: "NV", model: "Claude 4.5 Sonnet", status: "online" },
  { id: "frontend", name: "Pixel", role: "UI & BoardUI Specialist", initials: "PX", model: "GPT-5.4", status: "online" },
  { id: "qa", name: "Sentinel", role: "Verifier & QA", initials: "SN", model: "Gemini 2.5 Pro", status: "online" },
];

const INITIAL_THREAD: MultiAgentMsg[] = [
  {
    id: "ma-1",
    senderId: "architect",
    senderName: "Nova",
    initials: "NV",
    text: "TaskList and AgentProgress are extracted into reusable primitives under components/application/.",
  },
  {
    id: "ma-2",
    senderId: "frontend",
    senderName: "Pixel",
    initials: "PX",
    text: "Semantic tokens and composite typography are verified across light and dark modes.",
  },
];

/**
 * Multi-agent collaboration chat with individual/group mode switching
 * and live agent task progress.
 */
export function MultiAgentChat({ className }: { className?: string }) {
  const [mode, setMode] = useState<"group" | "direct">("group");
  const [selectedAgentId, setSelectedAgentId] = useState<string>(AGENTS[0].id);
  const [messages, setMessages] = useState<MultiAgentMsg[]>(INITIAL_THREAD);
  const [draft, setDraft] = useState("");
  const [running, setRunning] = useState(false);

  const selectedAgent = AGENTS.find((a) => a.id === selectedAgentId) ?? AGENTS[0];

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || running) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, senderId: "user", senderName: "You", initials: "YO", isUser: true, text: trimmed },
    ]);
    setDraft("");
    setRunning(true);

    window.setTimeout(() => {
      const responders = mode === "group" ? AGENTS.slice(0, 2) : [selectedAgent];
      setMessages((prev) => [
        ...prev,
        ...responders.map((agent, idx) => ({
          id: `a-${Date.now()}-${idx}`,
          senderId: agent.id,
          senderName: agent.name,
          initials: agent.initials,
          text:
            mode === "group"
              ? `[${agent.role}] Reviewed "${trimmed}" using ${agent.model} and synced the workspace.`
              : `Handled "${trimmed}" directly via ${agent.model}.`,
        })),
      ]);
      setRunning(false);
    }, 650);
  };

  return (
    <section
      className={cx(
        "flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiGroupLine className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-title-3-semibold text-text-primary">Multi-Agent Chat</h2>
            <p className="text-body-2-regular text-text-secondary">
              Collaborate with specialized agents in group or direct mode.
            </p>
          </div>
        </div>

        <SegmentedControl
          aria-label="Chat mode"
          selectedKeys={[mode]}
          onSelectionChange={(keys) => {
            const [key] = keys;
            if (key === "group" || key === "direct") setMode(key);
          }}
        >
          <SegmentedControlItem id="group">Group Chat</SegmentedControlItem>
          <SegmentedControlItem id="direct">Direct Agent</SegmentedControlItem>
        </SegmentedControl>
      </div>

      {/* Agent Roster */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {AGENTS.map((agent) => {
          const active = mode === "direct" && agent.id === selectedAgentId;
          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => {
                setSelectedAgentId(agent.id);
                setMode("direct");
              }}
              className={cx(
                "flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-start transition-colors",
                "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                active
                  ? "border-accent-500 bg-background-secondary-hover"
                  : "border-separator-border bg-background-secondary-default hover:bg-background-secondary-hover",
              )}
            >
              <Avatar initials={agent.initials} alt={agent.name} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-body-2-medium text-text-primary">{agent.name}</span>
                  <span className="size-1.5 rounded-full bg-accent-500" aria-hidden />
                </div>
                <p className="truncate text-caption-1-regular text-text-tertiary">{agent.role}</p>
              </div>
              <Chip variant="subtle" color="blue">
                <RiRobot2Line className="size-3" aria-hidden />
                {agent.model.split(" ")[0]}
              </Chip>
            </button>
          );
        })}
      </div>

      {/* Transcript */}
      <div className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-2xl border border-separator-border bg-background-secondary-default p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cx("flex items-start gap-2.5", msg.isUser && "flex-row-reverse")}
          >
            <Avatar initials={msg.initials} alt={msg.senderName} size="xs" />
            <div
              className={cx(
                "flex max-w-[80%] flex-col gap-0.5 rounded-2xl px-3.5 py-2",
                msg.isUser
                  ? "bg-accent-500 text-text-white"
                  : "border border-separator-border bg-background-primary-default text-text-primary",
              )}
            >
              {!msg.isUser && (
                <span className="text-caption-1-semibold text-text-tertiary">{msg.senderName}</span>
              )}
              <span className="text-body-2-regular">{msg.text}</span>
            </div>
          </div>
        ))}

        {running && (
          <AgentProgress
            tasks={buildTasksForPrompt(
              "Sync components",
              mode === "group" ? "Multi-Agent" : selectedAgent.name,
            ).map((t, i) => ({ ...t, status: i === 0 ? "running" : "pending" }))}
            modelName={mode === "group" ? "Group Routing" : selectedAgent.model}
          />
        )}
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
      >
        <Input
          aria-label="Multi-agent message"
          placeholder={
            mode === "group"
              ? "Broadcast a task to all agents…"
              : `Message ${selectedAgent.name} (${selectedAgent.role})…`
          }
          value={draft}
          onChange={(val) => setDraft(val)}
          className="flex-1"
        />
        <Button
          type="submit"
          variant="primary"
          size="small"
          iconOnly
          leadingIcon={RiArrowUpLine}
          aria-label="Send to agents"
        />
      </form>
    </section>
  );
}
