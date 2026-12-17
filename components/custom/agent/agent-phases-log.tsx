"use client";

import { useState } from "react";
import { RiCheckLine, RiPlayLine, RiRestartLine } from "@remixicon/react";
import {
  LogRow,
  ShimmerText,
  WorkingRow,
  useLogMotion,
  useRevealTicker,
} from "@/components/application/agent-log/agent-log";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { ProgressBar } from "@/components/base/progress/progress";
import { cx } from "@/utils/cx";

export interface AgentPhaseItem {
  id: string;
  phase: string;
  detail: string;
  status?: string;
}

const DEFAULT_PHASES: AgentPhaseItem[] = [
  {
    id: "context",
    phase: "Phase 1 · Inspect workspace",
    detail: "Scanned package.json, styles/theme.css, and app/layout.tsx",
    status: "Done",
  },
  {
    id: "tokens",
    phase: "Phase 2 · Verify design tokens",
    detail: "Confirmed semantic surfaces, typography scale, and dark mode tokens",
    status: "Done",
  },
  {
    id: "compose",
    phase: "Phase 3 · Assemble UI blocks",
    detail: "Mounted AgentThinking, AgentLog, ComposerLoader, and TokenInput",
    status: "Done",
  },
  {
    id: "verify",
    phase: "Phase 4 · Run quality checks",
    detail: "Checked reduced-motion fallbacks, RTL logical spacing, and focus rings",
    status: "Done",
  },
];

export interface AgentPhasesLogProps {
  title?: string;
  subtitle?: string;
  phases?: AgentPhaseItem[];
  className?: string;
}

function PhasesStream({
  phases,
  running,
}: {
  phases: AgentPhaseItem[];
  running: boolean;
}) {
  const reduce = useLogMotion();
  const revealed = useRevealTicker({
    total: phases.length,
    run: running,
    stepInterval: 850,
    startDelay: 250,
  });

  const progressPct = Math.round((revealed / Math.max(phases.length, 1)) * 100);

  return (
    <>
      <ProgressBar
        aria-label="Workflow completion"
        value={progressPct}
        label="Task progress"
      />

      <ul className="flex flex-col">
        {phases.slice(0, revealed).map((step, index) => {
          const isLastRevealed = index === revealed - 1 && revealed === phases.length;
          return (
            <LogRow
              key={step.id}
              first={index === 0}
              last={isLastRevealed}
              reduce={reduce}
              className="py-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-500/15 text-accent-600">
                    <RiCheckLine className="size-3.5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-body-medium text-text-primary">{step.phase}</p>
                    <p className="text-body-2-regular text-text-secondary">{step.detail}</p>
                  </div>
                </div>
                <Chip variant="subtle" color="lime">
                  {step.status ?? "Done"}
                </Chip>
              </div>
            </LogRow>
          );
        })}
        {revealed < phases.length && (
          <WorkingRow
            label={phases[revealed]?.phase ?? "Working"}
            reduce={reduce}
            className="ps-4"
          />
        )}
      </ul>

      {revealed < phases.length && (
        <p className="text-caption-1-regular text-text-tertiary">
          <ShimmerText>Streaming next phase…</ShimmerText>
        </p>
      )}
    </>
  );
}

/**
 * Reusable streaming agent phases log with progress bar and pause/replay controls.
 */
export function AgentPhasesLog({
  title = "Agent Phases & Streaming Log",
  subtitle = "Streaming phase execution with curved tree guide and progress bar.",
  phases = DEFAULT_PHASES,
  className,
}: AgentPhasesLogProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [running, setRunning] = useState(true);

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-title-2-medium text-text-primary">{title}</h2>
          <p className="text-body-regular text-text-secondary">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiPlayLine}
            onClick={() => setRunning((r) => !r)}
          >
            {running ? "Pause" : "Resume"}
          </Button>
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiRestartLine}
            onClick={() => {
              setReplayKey((k) => k + 1);
              setRunning(true);
            }}
          >
            Replay
          </Button>
        </div>
      </div>

      <PhasesStream key={replayKey} phases={phases} running={running} />
    </section>
  );
}
