"use client";

import { useState } from "react";
import { RiPlayLine, RiRobot2Line, RiSparklingLine } from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { StatusDot } from "@/components/base/badges/status-dot";
import { Button } from "@/components/base/buttons/button";
import { ProgressBar } from "@/components/base/progress/progress";
import { toast } from "@/components/base/toast/toast";
import { cx } from "@/utils/cx";

export interface SubAgentItem {
  id: string;
  name: string;
  role: string;
  model: string;
  status: "working" | "ready" | "done";
  task: string;
  progress: number;
}

const DEFAULT_SUB_AGENTS: SubAgentItem[] = [
  {
    id: "sa-architect",
    name: "UI Architect",
    role: "Design System & Tokens",
    model: "Claude Sonnet",
    status: "done",
    task: "Refactored BoardUI cards into reusable modules",
    progress: 100,
  },
  {
    id: "sa-data",
    name: "Data Engineer",
    role: "Charts & Tables",
    model: "GPT-5",
    status: "working",
    task: "Streaming KPI metrics and Recharts bindings",
    progress: 68,
  },
  {
    id: "sa-qa",
    name: "QA Verifier",
    role: "Types & Accessibility",
    model: "Gemini Pro",
    status: "ready",
    task: "Awaiting final build & RTL focus audit",
    progress: 25,
  },
];

export interface SubAgentsPanelProps {
  agents?: SubAgentItem[];
  className?: string;
}

/**
 * Reusable Sub-Agents orchestration panel showing role, model, live status, and progress.
 */
export function SubAgentsPanel({
  agents: initialAgents = DEFAULT_SUB_AGENTS,
  className,
}: SubAgentsPanelProps) {
  const [agents, setAgents] = useState<SubAgentItem[]>(initialAgents);

  const cycleAgent = (id: string) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const nextStatus = a.status === "ready" ? "working" : a.status === "working" ? "done" : "ready";
        const nextProgress = nextStatus === "done" ? 100 : nextStatus === "working" ? 65 : 15;
        toast(`${a.name}`, { description: `Status set to ${nextStatus}` });
        return { ...a, status: nextStatus, progress: nextProgress };
      }),
    );
  };

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiRobot2Line className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-title-2-medium text-text-primary">Sub-Agents</h2>
            <p className="text-body-regular text-text-secondary">
              Specialized worker agents with isolated roles, models, and task progress.
            </p>
          </div>
        </div>
        <Chip variant="subtle" color="blue">
          {agents.filter((a) => a.status === "working").length} active
        </Chip>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    alt={agent.name}
                    initials={agent.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                    size="sm"
                  />
                  <div>
                    <p className="text-body-medium text-text-primary">{agent.name}</p>
                    <p className="text-caption-1-regular text-text-tertiary">{agent.role}</p>
                  </div>
                </div>
                <Chip
                  variant="subtle"
                  color={agent.status === "done" ? "lime" : agent.status === "working" ? "blue" : "neutral"}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <StatusDot
                      halo={false}
                      color={agent.status === "done" ? "green" : agent.status === "working" ? "indigo" : "yellow"}
                    />
                    {agent.status}
                  </span>
                </Chip>
              </div>

              <p className="text-body-2-regular text-text-secondary">{agent.task}</p>
            </div>

            <div className="flex flex-col gap-3">
              <ProgressBar aria-label={`${agent.name} progress`} value={agent.progress} />
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-caption-1-regular text-text-tertiary">
                  <RiSparklingLine className="size-3.5" aria-hidden />
                  {agent.model}
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  leadingIcon={RiPlayLine}
                  onClick={() => cycleAgent(agent.id)}
                >
                  Cycle state
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
