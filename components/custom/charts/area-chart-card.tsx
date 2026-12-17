"use client";

import { useId, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Chip } from "@/components/base/badges/chip";
import { useCountUp } from "@/hooks/use-count-up";
import { cx } from "@/utils/cx";

export interface AreaSeriesPoint {
  label: string;
  primary: number;
  secondary: number;
}

const DEFAULT_DATA: AreaSeriesPoint[] = [
  { label: "Mon", primary: 1420, secondary: 890 },
  { label: "Tue", primary: 1680, secondary: 940 },
  { label: "Wed", primary: 1590, secondary: 1020 },
  { label: "Thu", primary: 2040, secondary: 1180 },
  { label: "Fri", primary: 2390, secondary: 1340 },
  { label: "Sat", primary: 1920, secondary: 1110 },
  { label: "Sun", primary: 2480, secondary: 1490 },
];

export interface AreaChartCardProps {
  title?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  data?: AreaSeriesPoint[];
  className?: string;
}

/**
 * Multi-series area chart card with count-up headline, hover readout,
 * and BoardUI semantic chart tokens.
 */
export function AreaChartCard({
  title = "Active Sessions",
  primaryLabel = "Desktop",
  secondaryLabel = "Mobile",
  data = DEFAULT_DATA,
  className,
}: AreaChartCardProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const gradPrimary = useId();
  const gradSecondary = useId();

  const totalPrimary = data.reduce((sum, d) => sum + d.primary, 0);
  const totalSecondary = data.reduce((sum, d) => sum + d.secondary, 0);
  const point = activeIndex !== null ? data[activeIndex] : null;

  const headline = point ? point.primary + point.secondary : totalPrimary + totalSecondary;
  const display = useCountUp(headline);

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
            <p className="text-title-1-medium tabular-nums text-text-primary">
              {display.toLocaleString()}
            </p>
            <Chip variant="bold" color="lime">
              +14.2%
            </Chip>
          </div>
          <p className="text-body-2-regular tabular-nums text-text-tertiary">
            {point
              ? `${primaryLabel} ${point.primary.toLocaleString()} · ${secondaryLabel} ${point.secondary.toLocaleString()}`
              : `${primaryLabel} ${totalPrimary.toLocaleString()} · ${secondaryLabel} ${totalSecondary.toLocaleString()}`}
          </p>
        </div>

        <dl className="flex items-center gap-4 text-body-2-medium text-text-secondary">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-1-active" aria-hidden />
            <dt>{primaryLabel}</dt>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-3-active" aria-hidden />
            <dt>{secondaryLabel}</dt>
          </div>
        </dl>
      </div>

      <div className="min-h-0 w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 6, right: 6, bottom: 0, left: 0 }}
            onMouseMove={(state) => {
              const index = Number(state?.activeTooltipIndex);
              if (state?.isTooltipActive && Number.isFinite(index)) setActiveIndex(index);
            }}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <defs>
              <linearGradient id={gradPrimary} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id={gradSecondary} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-chart-3)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--color-chart-3)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <YAxis
              width={40}
              tickLine={false}
              axisLine={false}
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
            <Area
              type="monotone"
              dataKey="secondary"
              stroke="var(--color-chart-3-active)"
              strokeWidth={2}
              fill={`url(#${gradSecondary})`}
            />
            <Area
              type="monotone"
              dataKey="primary"
              stroke="var(--color-chart-1-active)"
              strokeWidth={2.5}
              fill={`url(#${gradPrimary})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
