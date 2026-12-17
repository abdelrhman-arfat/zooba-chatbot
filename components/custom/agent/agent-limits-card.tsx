"use client";

import { useState } from "react";
import { RiCpuLine } from "@remixicon/react";
import { Meter } from "@/components/base/meter/meter";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { toast } from "@/components/base/toast/toast";
import { cx } from "@/utils/cx";

export interface AgentLimitsCardProps {
  className?: string;
}

/**
 * Agent usage and quota card built with BoardUI Meter (bar + dashes variants).
 */
export function AgentLimitsCard({ className }: AgentLimitsCardProps) {
  const [hoveredCredits, setHoveredCredits] = useState<number | null>(null);

  return (
    <section
      className={cx(
        "flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiCpuLine className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Agent Quotas & Limits</h3>
            <p className="text-body-2-regular text-text-secondary">
              Context window, monthly credits, and tool-call budget.
            </p>
          </div>
        </div>
        <Chip variant="subtle" color="cyan">
          {hoveredCredits !== null ? `Preview: ${hoveredCredits}%` : "Healthy"}
        </Chip>
      </div>

      <div className="flex flex-col gap-4">
        <Meter
          label="Monthly agent credits"
          value={64}
          variant="dashes"
          tone="accent"
          description="64,000 of 100,000 credits used this cycle"
          onHoverValueChange={setHoveredCredits}
        />
        <Meter
          label="Context window"
          value={42}
          tone="success"
          description="53,760 of 128,000 tokens in active thread"
        />
        <Meter
          label="Tool-call rate limit"
          value={82}
          tone="warning"
          description="82 of 100 requests per minute"
        />
      </div>

      <div className="flex items-center justify-end">
        <Button
          variant="secondary"
          size="small"
          onPress={() =>
            toast("Context compacted", {
              description: "Summarized earlier turns to free context tokens.",
            })
          }
        >
          Compact context
        </Button>
      </div>
    </section>
  );
}
