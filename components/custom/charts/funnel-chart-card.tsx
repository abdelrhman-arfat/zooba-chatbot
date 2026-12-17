"use client";

import { Chip } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";

export interface FunnelStage {
  stage: string;
  count: number;
  conversion: string;
}

const DEFAULT_STAGES: FunnelStage[] = [
  { stage: "Landing Visitors", count: 24500, conversion: "100%" },
  { stage: "Started Onboarding", count: 11270, conversion: "46%" },
  { stage: "Created Workspace", count: 6840, conversion: "28%" },
  { stage: "Upgraded to Pro", count: 1960, conversion: "8%" },
];

export interface FunnelChartCardProps {
  title?: string;
  subtitle?: string;
  stages?: FunnelStage[];
  className?: string;
}

/**
 * Conversion funnel card showing stage-by-stage volume and retention.
 */
export function FunnelChartCard({
  title = "Activation Funnel",
  subtitle = "Visitor to paid conversion",
  stages = DEFAULT_STAGES,
  className,
}: FunnelChartCardProps) {
  const top = Math.max(stages[0]?.count ?? 1, 1);

  return (
    <section
      className={cx(
        "flex min-w-0 flex-1 flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-title-3-semibold text-text-primary">{title}</h3>
          <p className="text-body-2-regular text-text-secondary">{subtitle}</p>
        </div>
        <Chip variant="bold" color="purple">
          8.0% CVR
        </Chip>
      </div>

      <div className="flex flex-col gap-3">
        {stages.map((item, idx) => {
          const widthPct = Math.max(12, Math.round((item.count / top) * 100));
          const barClass =
            idx === 0
              ? "bg-chart-2-active"
              : idx === 1
                ? "bg-chart-1-active"
                : idx === 2
                  ? "bg-chart-3-active"
                  : "bg-chart-4-active";
          return (
            <div
              key={item.stage}
              className="flex flex-col gap-1.5 rounded-2xl border border-separator-border bg-background-secondary-default p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-medium text-text-primary">{item.stage}</span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-body-medium text-text-primary">
                    {item.count.toLocaleString()}
                  </span>
                  <Chip variant="subtle" color="neutral">
                    {item.conversion}
                  </Chip>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-background-primary-default">
                <div
                  className={cx("h-full rounded-full transition-[width] duration-500", barClass)}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
