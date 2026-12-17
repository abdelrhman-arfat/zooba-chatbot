"use client";

import { useState } from "react";
import { Chip } from "@/components/base/badges/chip";
import { cx } from "@/utils/cx";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Deterministic 12-week activity matrix (values 0..4)
const DEFAULT_MATRIX: number[][] = [
  [1, 2, 0, 3, 4, 2, 1, 3, 4, 2, 3, 4],
  [2, 3, 1, 4, 3, 2, 2, 4, 3, 3, 4, 4],
  [0, 1, 2, 3, 2, 1, 3, 2, 4, 3, 2, 3],
  [3, 4, 2, 2, 4, 3, 2, 4, 3, 4, 3, 4],
  [2, 2, 3, 4, 3, 4, 3, 3, 2, 4, 4, 3],
  [1, 0, 1, 2, 1, 2, 1, 1, 2, 1, 2, 2],
  [0, 1, 0, 1, 2, 1, 0, 2, 1, 1, 1, 2],
];

const LEVEL_CLASSES: Record<number, string> = {
  0: "bg-background-secondary-default",
  1: "bg-accent-100",
  2: "bg-accent-300",
  3: "bg-accent-500",
  4: "bg-accent-700",
};

export interface HeatmapChartCardProps {
  title?: string;
  matrix?: number[][];
  className?: string;
}

/**
 * Activity heatmap card using BoardUI accent ramp tokens.
 */
export function HeatmapChartCard({
  title = "Workspace Activity",
  matrix = DEFAULT_MATRIX,
  className,
}: HeatmapChartCardProps) {
  const [hovered, setHovered] = useState<{ day: string; week: number; level: number } | null>(null);
  const totalEvents = matrix.flat().reduce((sum, n) => sum + n * 14, 0);

  return (
    <section
      className={cx(
        "flex min-w-0 flex-1 flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-title-3-semibold text-text-primary">{title}</h3>
          <p className="text-body-2-regular tabular-nums text-text-secondary">
            {hovered
              ? `${hovered.day}, Week ${hovered.week + 1}: ${hovered.level * 14} events`
              : `${totalEvents.toLocaleString()} events across 12 weeks`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-caption-1-regular text-text-tertiary">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className={cx("size-3 rounded-xs", LEVEL_CLASSES[lvl])} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 overflow-x-auto pb-1">
        {matrix.map((row, dayIdx) => (
          <div key={DAYS[dayIdx]} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-caption-1-regular text-text-tertiary">
              {DAYS[dayIdx]}
            </span>
            <div className="grid flex-1 grid-cols-12 gap-1.5">
              {row.map((level, weekIdx) => (
                <button
                  key={`${dayIdx}-${weekIdx}`}
                  type="button"
                  aria-label={`${DAYS[dayIdx]} week ${weekIdx + 1}: ${level * 14} events`}
                  onMouseEnter={() => setHovered({ day: DAYS[dayIdx], week: weekIdx, level })}
                  onMouseLeave={() => setHovered(null)}
                  className={cx(
                    "h-5 w-full rounded-sm transition-transform duration-150 hover:scale-105 focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                    LEVEL_CLASSES[level] ?? LEVEL_CLASSES[0],
                  )}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-caption-1-regular text-text-tertiary">12 weeks ago</span>
        <Chip variant="subtle" color="neutral">
          Daily cadence
        </Chip>
        <span className="text-caption-1-regular text-text-tertiary">Today</span>
      </div>
    </section>
  );
}
