"use client";

import { RiArrowDownSLine, RiCheckLine, RiSparklingLine } from "@remixicon/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { AgentThinking } from "@/components/application/agent-thinking/agent-thinking";
import { cx } from "@/utils/cx";

export type AgentTaskStatus = "pending" | "running" | "completed";

export interface AgentTaskItem {
  id: string;
  title: string;
  runningTitle?: string;
  detail?: string;
  status: AgentTaskStatus;
}

export interface AgentProgressProps {
  tasks: AgentTaskItem[];
  modelName?: string | null;
  defaultOpen?: boolean;
  className?: string;
}

const EASE_OUT = [0.22, 0.61, 0.36, 1] as const;

/**
 * Collapsible multi-step AI task progress card with animated pending, running,
 * and completed states.
 */
export function AgentProgress({
  tasks,
  modelName,
  defaultOpen = true,
  className,
}: AgentProgressProps) {
  const [open, setOpen] = useState(defaultOpen);
  const reduceMotion = useReducedMotion();

  if (tasks.length === 0) return null;

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const activeTask = tasks.find((t) => t.status === "running");
  const allDone = completedCount === tasks.length;
  const pct = Math.round((completedCount / tasks.length) * 100);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, filter: "blur(4px)", y: 6 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      className={cx(
        "overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default shadow-card",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-start transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {allDone ? (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-500 text-text-white">
              <RiCheckLine className="size-3.5" aria-hidden />
            </span>
          ) : (
            <AgentThinking
              variant="wave"
              label={activeTask?.runningTitle ?? "Executing tasks"}
              showTimer
              className="min-w-0"
            />
          )}

          {allDone && (
            <span className="truncate text-body-2-medium text-text-primary">
              All {tasks.length} tasks completed
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {modelName && (
            <span className="hidden items-center gap-1 rounded-full bg-background-secondary-default px-2.5 py-0.5 text-caption-1-regular text-text-tertiary sm:inline-flex">
              <RiSparklingLine className="size-3 shrink-0" aria-hidden />
              <span className="max-w-[16ch] truncate">{modelName}</span>
            </span>
          )}

          <span
            className={cx(
              "rounded-full px-2 py-0.5 text-caption-1-semibold tabular-nums",
              allDone
                ? "bg-accent-50 text-accent-700 dark:bg-accent-950 dark:text-accent-300"
                : "bg-background-secondary-default text-text-secondary",
            )}
          >
            {completedCount}/{tasks.length}
          </span>

          <RiArrowDownSLine
            className={cx(
              "size-4 text-foreground-icon-tertiary transition-transform duration-200",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </div>
      </button>

      <div className="h-[2px] w-full bg-background-secondary-default">
        <motion.div
          className="h-full bg-accent-500"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: reduceMotion ? 0 : 0.3, ease: EASE_OUT }}
        />
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <ul className="flex flex-col gap-1.5 p-3">
              {tasks.map((task, idx) => {
                const isRunning = task.status === "running";
                const isDone = task.status === "completed";

                return (
                  <motion.li
                    key={task.id}
                    initial={reduceMotion ? false : { opacity: 0, filter: "blur(3px)", y: 4 }}
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: reduceMotion ? 0 : idx * 0.04,
                      ease: EASE_OUT,
                    }}
                    className={cx(
                      "flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors duration-150",
                      isRunning ? "bg-background-secondary-default" : "bg-transparent",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <TaskStatusIndicator status={task.status} />
                      <span
                        className={cx(
                          "truncate text-body-2-regular transition-colors duration-150",
                          isRunning && "text-body-2-medium text-text-primary",
                          isDone && "text-text-secondary",
                          task.status === "pending" && "text-text-tertiary",
                        )}
                      >
                        {isRunning ? (task.runningTitle ?? task.title) : task.title}
                      </span>
                    </div>

                    {task.detail && (
                      <span className="shrink-0 rounded-full bg-background-secondary-default px-2 py-0.5 text-caption-1-regular text-text-tertiary">
                        {task.detail}
                      </span>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function TaskStatusIndicator({ status }: { status: AgentTaskStatus }) {
  if (status === "completed") {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-500 text-text-white">
        <RiCheckLine className="size-3.5" aria-hidden />
      </span>
    );
  }

  if (status === "running") {
    return (
      <span
        className="flex size-5 shrink-0 animate-spin items-center justify-center rounded-full border-2 border-accent-500/25 border-t-accent-500"
        aria-hidden
      />
    );
  }

  return (
    <span
      className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border-button-default bg-background-secondary-default"
      aria-hidden
    >
      <span className="size-1.5 rounded-full bg-foreground-icon-quaternary" />
    </span>
  );
}

export function buildTasksForPrompt(prompt: string, providerLabel?: string): AgentTaskItem[] {
  const lower = prompt.toLowerCase();
  const modelTarget = providerLabel ? `${providerLabel} model` : "active model";

  if (/code|component|bug|fix|build|create|ui|react|next|api/.test(lower)) {
    return [
      {
        id: "step-1",
        runningTitle: "Analyzing request & requirements",
        title: "Analyzed request & requirements",
        detail: "Intent",
        status: "pending",
      },
      {
        id: "step-2",
        runningTitle: "Checking architecture & component patterns",
        title: "Checked architecture & component patterns",
        detail: "Context",
        status: "pending",
      },
      {
        id: "step-3",
        runningTitle: `Generating solution with ${modelTarget}`,
        title: `Generated solution with ${modelTarget}`,
        detail: "Synthesis",
        status: "pending",
      },
      {
        id: "step-4",
        runningTitle: "Verifying edge cases & formatting reply",
        title: "Verified edge cases & formatted reply",
        detail: "Quality",
        status: "pending",
      },
    ];
  }

  return [
    {
      id: "step-1",
      runningTitle: "Understanding prompt & intent",
      title: "Understood prompt & intent",
      detail: "Parse",
      status: "pending",
    },
    {
      id: "step-2",
      runningTitle: "Gathering relevant context",
      title: "Gathered relevant context",
      detail: "Context",
      status: "pending",
    },
    {
      id: "step-3",
      runningTitle: `Reasoning with ${modelTarget}`,
      title: `Reasoned with ${modelTarget}`,
      detail: "Model",
      status: "pending",
    },
    {
      id: "step-4",
      runningTitle: "Composing final response",
      title: "Composed final response",
      detail: "Output",
      status: "pending",
    },
  ];
}
