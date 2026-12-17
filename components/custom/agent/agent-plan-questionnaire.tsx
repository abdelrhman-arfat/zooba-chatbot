"use client";

import { useState } from "react";
import { RiCheckDoubleLine, RiQuestionnaireLine } from "@remixicon/react";
import { RadioGroup } from "@/components/base/radio/radio";
import { RadioCard } from "@/components/base/radio/radio-card";
import { CheckboxCard } from "@/components/base/checkbox/checkbox-card";
import { Button } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { toast } from "@/components/base/toast/toast";
import { cx } from "@/utils/cx";

export interface AgentPlanQuestionnaireProps {
  className?: string;
}

/**
 * Interactive plan-mode questionnaire card for clarifying requirements
 * before an agent commits to implementation.
 */
export function AgentPlanQuestionnaire({ className }: AgentPlanQuestionnaireProps) {
  const [strategy, setStrategy] = useState("incremental");
  const [checks, setChecks] = useState<Record<string, boolean>>({
    types: true,
    build: true,
    dark: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const toggleCheck = (key: string, selected: boolean) => {
    setChecks((prev) => ({ ...prev, [key]: selected }));
    setSubmitted(false);
  };

  return (
    <section
      className={cx(
        "flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiQuestionnaireLine className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Plan Mode Questionnaire</h3>
            <p className="text-body-2-regular text-text-secondary">
              Confirm rollout strategy and verification checks before the agent applies edits.
            </p>
          </div>
        </div>
        <Chip variant="subtle" color={submitted ? "lime" : "blue"}>
          {submitted ? "Confirmed" : "Awaiting input"}
        </Chip>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-body-medium text-text-primary">
          1. Rollout strategy (single select)
        </span>
        <RadioGroup
          aria-label="Rollout strategy"
          value={strategy}
          onChange={(val) => {
            setStrategy(val);
            setSubmitted(false);
          }}
          className="flex flex-col gap-2"
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            <RadioCard
              value="incremental"
              title="Incremental"
              description="Ship one route and verify before continuing"
            />
            <RadioCard
              value="parallel"
              title="Full batch"
              description="Generate all routes and verify together"
            />
          </div>
        </RadioGroup>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-body-medium text-text-primary">
          2. Automated checks (multi select)
        </span>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <CheckboxCard
            isSelected={checks.types}
            onChange={(val) => toggleCheck("types", val)}
            title="TypeScript"
            description="Run tsc --noEmit"
          />
          <CheckboxCard
            isSelected={checks.build}
            onChange={(val) => toggleCheck("build", val)}
            title="Next.js build"
            description="Verify production bundle"
          />
          <CheckboxCard
            isSelected={checks.dark}
            onChange={(val) => toggleCheck("dark", val)}
            title="Dark mode audit"
            description="Check semantic tokens"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="primary"
          size="small"
          leadingIcon={RiCheckDoubleLine}
          onPress={() => {
            setSubmitted(true);
            const activeChecks = Object.entries(checks)
              .filter(([, v]) => v)
              .map(([k]) => k)
              .join(", ");
            toast.success("Plan confirmed", {
              description: `Strategy: ${strategy} · Checks: ${activeChecks || "none"}`,
            });
          }}
        >
          Confirm plan
        </Button>
      </div>
    </section>
  );
}
