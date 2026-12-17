"use client";

import { Chip } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";

export interface BarListItem {
  label: string;
  value: number;
  hint?: string;
}

const DEFAULT_ITEMS: BarListItem[] = [
  { label: "Organic Search", value: 4820, hint: "38%" },
  { label: "Direct & Bookmarks", value: 3190, hint: "25%" },
  { label: "Developer Docs", value: 2410, hint: "19%" },
  { label: "GitHub Referrals", value: 1480, hint: "12%" },
  { label: "Community & Discord", value: 760, hint: "6%" },
];

export interface BarListCardProps {
  title?: string;
  subtitle?: string;
  items?: BarListItem[];
  className?: string;
}

/**
 * Ranked horizontal bar list card with proportional semantic fills.
 */
export function BarListCard({
  title = "Traffic Channels",
  subtitle = "Last 30 days · 12,660 visits",
  items = DEFAULT_ITEMS,
  className,
}: BarListCardProps) {
  const max = Math.max(...items.map((item) => item.value), 1);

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
        <Chip variant="subtle" color="blue">
          Live
        </Chip>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const pct = Math.max(6, Math.round((item.value / max) * 100));
          return (
            <li key={item.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-medium text-text-primary">{item.label}</span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-body-medium text-text-primary">
                    {item.value.toLocaleString()}
                  </span>
                  {item.hint && (
                    <span className="text-caption-1-regular text-text-tertiary">{item.hint}</span>
                  )}
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-background-secondary-default">
                <div
                  className="h-full rounded-full bg-chart-1-active transition-[width] duration-500 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
