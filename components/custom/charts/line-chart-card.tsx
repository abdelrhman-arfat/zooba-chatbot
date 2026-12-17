"use client";

import { useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Chip } from "@/components/base/badges/chip";
import { useCountUp } from "@/hooks/use-count-up";
import { cx } from "@/utils/cx";

export interface LatencyPoint {
  label: string;
  p50: number;
  p95: number;
}

const DEFAULT_DATA: LatencyPoint[] = [
  { label: "00:00", p50: 42, p95: 118 },
  { label: "04:00", p50: 38, p95: 104 },
  { label: "08:00", p50: 54, p95: 146 },
  { label: "12:00", p50: 68, p95: 182 },
  { label: "16:00", p50: 61, p95: 164 },
  { label: "20:00", p50: 49, p95: 132 },
  { label: "23:59", p50: 44, p95: 121 },
];

export interface LineChartCardProps {
  title?: string;
  data?: LatencyPoint[];
  className?: string;
}

/**
 * Multi-line trend chart card for latency / performance percentiles.
 */
export function LineChartCard({
  title = "API Response Latency",
  data = DEFAULT_DATA,
  className,
}: LineChartCardProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const avgP50 = Math.round(data.reduce((s, d) => s + d.p50, 0) / data.length);
  const point = activeIndex !== null ? data[activeIndex] : null;
  const display = useCountUp(point ? point.p50 : avgP50);

  return (
    <section
      className={cx(
        "flex h-[344px] min-w-0 flex-1 flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-body-medium text-text-secondary">
            {point ? `${title} · ${point.label}` : title}
          </p>
          <div className="flex items-center gap-2">
            <p className="text-title-1-medium tabular-nums text-text-primary">{display} ms</p>
            <Chip variant="bold" color="cyan">
              p50 median
            </Chip>
          </div>
          <p className="text-body-2-regular tabular-nums text-text-tertiary">
            {point ? `p95 tail: ${point.p95} ms` : "Target SLA: < 80 ms median"}
          </p>
        </div>

        <dl className="flex items-center gap-4 text-body-2-medium text-text-secondary">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-4-active" aria-hidden />
            <dt>p50</dt>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-5-active" aria-hidden />
            <dt>p95</dt>
          </div>
        </dl>
      </div>

      <div className="min-h-0 w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 6, right: 6, bottom: 0, left: 0 }}
            onMouseMove={(state) => {
              const index = Number(state?.activeTooltipIndex);
              if (state?.isTooltipActive && Number.isFinite(index)) setActiveIndex(index);
            }}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <YAxis
              width={40}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}ms`}
              tick={{ fontSize: 12, fill: "var(--color-text-tertiary)" }}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tick={{ fontSize: 12, fill: "var(--color-text-tertiary)" }}
            />
            <Tooltip
              content={() => null}
              cursor={{ stroke: "var(--color-chart-cursor)", strokeWidth: 1, strokeDasharray: "4 4" }}
            />
            <Line
              type="monotone"
              dataKey="p95"
              stroke="var(--color-chart-5-active)"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="p50"
              stroke="var(--color-chart-4-active)"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
