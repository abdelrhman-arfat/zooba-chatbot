"use client";

import { useState } from "react";
import {
  AgentThinking,
  type AgentThinkingTone,
  type AgentThinkingVariant,
} from "@/components/application/agent-thinking/agent-thinking";
import { Chip } from "@/components/base/badges/chip";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";

const THINKING_VARIANTS: { id: AgentThinkingVariant; title: string; subtitle: string }[] = [
  { id: "wave", title: "Wave", subtitle: "Diagonal wavefront across dot grid" },
  { id: "spin", title: "Spin", subtitle: "Orbiting head around dot grid" },
  { id: "stars", title: "Stars", subtitle: "Staggered twinkling sparkles" },
  { id: "infinity", title: "Infinity", subtitle: "Comet trail along figure-eight" },
];

export interface AgentThinkingShowcaseProps {
  defaultTone?: AgentThinkingTone;
  className?: string;
}

/**
 * Reusable showcase of all four BoardUI AgentThinking variants with tone switching.
 */
export function AgentThinkingShowcase({
  defaultTone = "default",
  className,
}: AgentThinkingShowcaseProps) {
  const [tone, setTone] = useState<AgentThinkingTone>(defaultTone);

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-title-2-medium text-text-primary">Agent Thinking Variants</h2>
          <p className="text-body-regular text-text-secondary">
            Curated reasoning indicators with shimmering labels and elapsed timers.
          </p>
        </div>
        <SegmentedControl
          aria-label="Thinking tone"
          selectedKeys={[tone]}
          onSelectionChange={(keys) => {
            const [k] = keys;
            if (k !== undefined) setTone(String(k) as AgentThinkingTone);
          }}
        >
          <SegmentedControlItem id="subtle">Subtle</SegmentedControlItem>
          <SegmentedControlItem id="default">Default</SegmentedControlItem>
          <SegmentedControlItem id="primary">Primary</SegmentedControlItem>
          <SegmentedControlItem id="accent">Accent</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {THINKING_VARIANTS.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-body-medium text-text-primary">{item.title}</span>
              <Chip variant="subtle" color="neutral">
                {item.id}
              </Chip>
            </div>
            <div className="flex min-h-10 items-center rounded-xl bg-background-primary-default px-3 py-2">
              <AgentThinking variant={item.id} tone={tone} label="Thinking" showTimer />
            </div>
            <p className="text-caption-1-regular text-text-tertiary">{item.subtitle}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
