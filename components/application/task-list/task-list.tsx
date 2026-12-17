"use client";

import { RiCheckLine, RiLoader4Line, RiTerminalLine } from "@remixicon/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ComponentType } from "react";

import { cx } from "@/utils/cx";

export interface TaskListChip {
  label: string;
}

export interface TaskListStep {
  label: string;
  chips?: TaskListChip[];
}

export interface TaskListEntry {
  id?: string;
  title: string;
  runningTitle?: string;
  icon?: ComponentType<{ className?: string }>;
  status?: "pending" | "running" | "completed";
  steps: TaskListStep[];
}

export interface TaskListProps {
  tasks: TaskListEntry[];
  className?: string;
}

const EASE_OUT = [0.22, 0.61, 0.36, 1] as const;

/**
 * Streaming agent task log: tasks reveal step by step with soft height,
 * blur-in entrance, and a shimmering running title.
 */
export function TaskList({ tasks, className }: TaskListProps) {
  const reduceMotion = useReducedMotion();

  if (tasks.length === 0) return null;

  return (
    <div className={cx("flex flex-col gap-3", className)}>
      {tasks.map((task, idx) => (
        <TaskListItem
          key={task.id ?? `${task.title}-${idx}`}
          task={task}
          reduceMotion={Boolean(reduceMotion)}
        />
      ))}
    </div>
  );
}

function TaskListItem({
  task,
  reduceMotion,
}: {
  task: TaskListEntry;
  reduceMotion: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const Icon = task.icon ?? RiTerminalLine;
  const status = task.status ?? "completed";
  const isRunning = status === "running";

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, filter: "blur(4px)", y: 5 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      className="overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default shadow-card"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-4 py-3 text-start transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cx(
              "flex size-6 shrink-0 items-center justify-center rounded-lg",
              isRunning
                ? "bg-accent-50 text-accent-600 dark:bg-accent-950 dark:text-accent-300"
                : "bg-background-secondary-default text-foreground-icon-secondary",
            )}
          >
            {isRunning ? (
              <RiLoader4Line className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Icon className="size-3.5" aria-hidden />
            )}
          </span>
          <span
            className={cx(
              "truncate text-body-2-medium",
              isRunning ? "animate-pulse text-text-primary" : "text-text-primary",
            )}
          >
            {isRunning ? (task.runningTitle ?? task.title) : task.title}
          </span>
        </div>

        <span className="flex shrink-0 items-center gap-1.5 text-caption-1-regular text-text-tertiary">
          {status === "completed" && (
            <RiCheckLine className="size-3.5 text-accent-500" aria-hidden />
          )}
          <span>{task.steps.length} steps</span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && task.steps.length > 0 && (
          <motion.div
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden border-t border-separator-border bg-background-secondary-default"
          >
            <ul className="flex flex-col gap-1.5 px-4 py-3">
              {task.steps.map((step, stepIdx) => (
                <motion.li
                  key={`${step.label}-${stepIdx}`}
                  initial={reduceMotion ? false : { opacity: 0, filter: "blur(3px)", y: 3 }}
                  animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: reduceMotion ? 0 : stepIdx * 0.04,
                    ease: EASE_OUT,
                  }}
                  className="flex flex-wrap items-center gap-2 text-body-2-regular text-text-secondary"
                >
                  <span className="size-1.5 shrink-0 rounded-full bg-foreground-icon-quaternary" />
                  <span>{step.label}</span>
                  {step.chips?.map((chip) => (
                    <span
                      key={chip.label}
                      className="rounded-md border border-border-button-default bg-background-primary-default px-2 py-0.5 text-caption-1-semibold text-text-primary"
                    >
                      {chip.label}
                    </span>
                  ))}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
