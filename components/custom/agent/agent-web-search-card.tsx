"use client";

import { useState } from "react";
import { RiGlobalLine, RiSearchLine } from "@remixicon/react";
import {
  LogRow,
  WorkingRow,
  useLogMotion,
  useRevealTicker,
} from "@/components/application/agent-log/agent-log";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";

const SEARCH_RESULTS = [
  {
    id: "r1",
    domain: "boardui.com",
    title: "BoardUI Semantic Token Architecture",
    snippet: "Semantic tokens map onto primitive ramps and flip automatically under .dark.",
  },
  {
    id: "r2",
    domain: "react-spectrum.adobe.com",
    title: "React Aria Components Accessibility",
    snippet: "Keyboard navigation, focus management, and RTL direction via I18nProvider.",
  },
  {
    id: "r3",
    domain: "nextjs.org",
    title: "Next.js App Router Client Boundaries",
    snippet: "Interactive tables and charts run inside 'use client' modules.",
  },
];

export interface AgentWebSearchCardProps {
  query?: string;
  className?: string;
}

/**
 * Agent web-search trace card showing streaming source lookups and citations.
 */
export function AgentWebSearchCard({
  query = "BoardUI semantic tokens & React Aria RTL patterns",
  className,
}: AgentWebSearchCardProps) {
  const [runId, setRunId] = useState(0);
  const reduce = useLogMotion();
  const revealed = useRevealTicker({
    total: SEARCH_RESULTS.length,
    run: true,
    stepInterval: 700,
    startDelay: 250,
  });

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiSearchLine className="size-4" aria-hidden />
          </span>
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Web Search & Citations</h3>
            <p className="text-body-2-regular text-text-secondary">{query}</p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="small"
          onPress={() => setRunId((n) => n + 1)}
        >
          Re-run search
        </Button>
      </div>

      <ul key={runId} className="flex flex-col">
        {SEARCH_RESULTS.slice(0, revealed).map((item, idx) => (
          <LogRow
            key={item.id}
            first={idx === 0}
            last={idx === revealed - 1 && revealed === SEARCH_RESULTS.length}
            reduce={reduce}
            className="py-1.5"
          >
            <div className="flex flex-col gap-1 rounded-xl border border-separator-border bg-background-secondary-default px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-body-medium text-text-primary">{item.title}</span>
                <Chip variant="subtle" color="neutral">
                  <span className="inline-flex items-center gap-1">
                    <RiGlobalLine className="size-3" aria-hidden />
                    {item.domain}
                  </span>
                </Chip>
              </div>
              <p className="text-body-2-regular text-text-secondary">{item.snippet}</p>
            </div>
          </LogRow>
        ))}
        {revealed < SEARCH_RESULTS.length && (
          <WorkingRow label="Fetching sources" reduce={reduce} className="ps-4" />
        )}
      </ul>
    </section>
  );
}
