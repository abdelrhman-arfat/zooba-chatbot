"use client";

import { Chip } from "@/components/base/badges/chip";
import { ProgressBar } from "@/components/base/progress/progress";
import { cx } from "@/utils/cx";

export interface ProjectStage {
  id: string;
  name: string;
  tasks: { id: string; title: string; tag: string }[];
}

export interface ProjectPhase {
  id: string;
  name: string;
  window: string;
  progress: number;
  status: "Completed" | "In Progress" | "Planned";
}

const DEFAULT_STAGES: ProjectStage[] = [
  {
    id: "st-backlog",
    name: "Backlog",
    tasks: [
      { id: "t-1", title: "Audit dark-mode chart contrasts", tag: "Tokens" },
      { id: "t-2", title: "Add RTL keyboard tests", tag: "A11y" },
    ],
  },
  {
    id: "st-progress",
    name: "In Progress",
    tasks: [
      { id: "t-3", title: "Reusable Project Board modules", tag: "UI" },
      { id: "t-4", title: "Sub-agent task streaming", tag: "Agent" },
    ],
  },
  {
    id: "st-review",
    name: "In Review",
    tasks: [{ id: "t-5", title: "Team invite & role permissions", tag: "Auth" }],
  },
  {
    id: "st-done",
    name: "Done",
    tasks: [
      { id: "t-6", title: "BoardUI theme & typography sync", tag: "Core" },
      { id: "t-7", title: "Folder & file upload manager", tag: "Files" },
    ],
  },
];

const DEFAULT_PHASES: ProjectPhase[] = [
  { id: "ph-1", name: "Phase 1 · Foundation & Tokens", window: "Week 1", progress: 100, status: "Completed" },
  { id: "ph-2", name: "Phase 2 · Core Modules & Charts", window: "Week 2", progress: 75, status: "In Progress" },
  { id: "ph-3", name: "Phase 3 · Agentic Workflows", window: "Week 3", progress: 40, status: "In Progress" },
  { id: "ph-4", name: "Phase 4 · QA & Production Release", window: "Week 4", progress: 10, status: "Planned" },
];

export interface ProjectStagesPhasesProps {
  stages?: ProjectStage[];
  phases?: ProjectPhase[];
  className?: string;
}

/**
 * Reusable Project Stages (Kanban columns) + Phases timeline component.
 */
export function ProjectStagesPhases({
  stages = DEFAULT_STAGES,
  phases = DEFAULT_PHASES,
  className,
}: ProjectStagesPhasesProps) {
  return (
    <div className={cx("flex flex-col gap-6", className)}>
      {/* Phases */}
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div>
          <h3 className="text-title-3-semibold text-text-primary">Delivery Phases</h3>
          <p className="text-body-2-regular text-text-secondary">
            Milestone progress across the current project roadmap.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {phases.map((phase) => (
            <div
              key={phase.id}
              className="flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-secondary-default p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-medium text-text-primary">{phase.name}</span>
                <Chip
                  variant="subtle"
                  color={
                    phase.status === "Completed"
                      ? "lime"
                      : phase.status === "In Progress"
                        ? "blue"
                        : "neutral"
                  }
                >
                  {phase.status}
                </Chip>
              </div>
              <ProgressBar aria-label={phase.name} value={phase.progress} />
              <div className="flex items-center justify-between text-caption-1-regular text-text-tertiary">
                <span>{phase.window}</span>
                <span className="tabular-nums">{phase.progress}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stages Board */}
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div>
          <h3 className="text-title-3-semibold text-text-primary">Stages Board</h3>
          <p className="text-body-2-regular text-text-secondary">
            Work items organized by current workflow stage.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((stage) => (
            <div
              key={stage.id}
              className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-body-medium text-text-primary">{stage.name}</span>
                <Chip variant="subtle" color="neutral">
                  {stage.tasks.length}
                </Chip>
              </div>
              <div className="flex flex-col gap-2">
                {stage.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3"
                  >
                    <p className="text-body-2-medium text-text-primary">{task.title}</p>
                    <div>
                      <Chip variant="subtle" color="cyan">
                        {task.tag}
                      </Chip>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
