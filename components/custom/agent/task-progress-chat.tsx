"use client";

import { useState } from "react";
import { RiArrowUpLine, RiCheckLine, RiChat3Line } from "@remixicon/react";
import { AgentThinking } from "@/components/application/agent-thinking/agent-thinking";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { ProgressBar } from "@/components/base/progress/progress";
import { cx } from "@/utils/cx";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
}

interface TaskStep {
  id: string;
  label: string;
  done: boolean;
}

const INITIAL_MESSAGES: ChatEntry[] = [
  {
    id: "m1",
    role: "user",
    text: "Sync the project board modules and verify sub-agent progress.",
  },
  {
    id: "m2",
    role: "assistant",
    text: "Running Phase 2 now — Stages, Modules, Files, and Team panels are wired to reusable components.",
  },
];

const INITIAL_TASKS: TaskStep[] = [
  { id: "t1", label: "Parse project schema & stages", done: true },
  { id: "t2", label: "Sync uploaded folders & files", done: true },
  { id: "t3", label: "Validate team roles & invites", done: false },
  { id: "t4", label: "Publish design system routes", done: false },
];

export interface TaskProgressChatProps {
  className?: string;
}

/**
 * Integrated chat + live task progress tracker component.
 */
export function TaskProgressChat({ className }: TaskProgressChatProps) {
  const [messages, setMessages] = useState<ChatEntry[]>(INITIAL_MESSAGES);
  const [tasks, setTasks] = useState<TaskStep[]>(INITIAL_TASKS);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);

  const completed = tasks.filter((t) => t.done).length;
  const pct = Math.round((completed / Math.max(tasks.length, 1)) * 100);

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const userMsg: ChatEntry = { id: `u-${Date.now()}`, role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setThinking(true);

    window.setTimeout(() => {
      setTasks((prev) => {
        const nextIdx = prev.findIndex((t) => !t.done);
        if (nextIdx === -1) return prev;
        return prev.map((t, i) => (i === nextIdx ? { ...t, done: true } : t));
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: `Processed "${trimmed}" and advanced the active task checklist.`,
        },
      ]);
      setThinking(false);
    }, 650);
  };

  return (
    <section
      className={cx(
        "grid gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-6 lg:grid-cols-[1.35fr_1fr]",
        className,
      )}
    >
      {/* Left: Chat Thread */}
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <RiChat3Line className="size-5 text-foreground-icon-primary" aria-hidden />
            <h2 className="text-title-3-semibold text-text-primary">Task Progress Chat</h2>
          </div>
          {thinking && <AgentThinking variant="wave" label="Updating" />}
        </div>

        <div className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-2xl border border-separator-border bg-background-secondary-default p-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cx(
                "flex items-start gap-2.5",
                msg.role === "user" && "flex-row-reverse",
              )}
            >
              <Avatar
                alt={msg.role === "user" ? "You" : "Agent"}
                initials={msg.role === "user" ? "Y" : "AI"}
                size="xs"
              />
              <div
                className={cx(
                  "max-w-[82%] rounded-2xl px-3.5 py-2 text-body-2-regular",
                  msg.role === "user"
                    ? "bg-accent-500 text-text-white"
                    : "border border-separator-border bg-background-primary-default text-text-primary",
                )}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <Input
            aria-label="Task chat message"
            placeholder="Send an instruction to advance tasks…"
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
            aria-label="Send message"
          />
        </form>
      </div>

      {/* Right: Live Task Checklist */}
      <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-body-medium text-text-primary">Live Task Progress</span>
          <Chip variant="subtle" color={pct === 100 ? "lime" : "blue"}>
            {completed}/{tasks.length} done
          </Chip>
        </div>

        <ProgressBar aria-label="Task checklist progress" value={pct} />

        <ul className="flex flex-col gap-2">
          {tasks.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() =>
                  setTasks((prev) =>
                    prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                  )
                }
                className="flex w-full items-center gap-2.5 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-start transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
              >
                <span
                  className={cx(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border",
                    task.done
                      ? "border-accent-500 bg-accent-500 text-text-white"
                      : "border-border-button-default bg-transparent",
                  )}
                >
                  {task.done && <RiCheckLine className="size-3.5" aria-hidden />}
                </span>
                <span
                  className={cx(
                    "text-body-2-regular",
                    task.done ? "text-text-tertiary line-through" : "text-text-primary",
                  )}
                >
                  {task.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
