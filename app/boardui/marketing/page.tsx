"use client";

import {
  RiArrowRightUpLine,
  RiCursorLine,
  RiFundsLine,
  RiMegaphoneLine,
  RiUserAddLine,
} from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { Chip } from "@/components/base/badges/chip";
import { AreaChartCard } from "@/components/custom/charts/area-chart-card";
import { BarListCard } from "@/components/custom/charts/bar-list-card";
import { FunnelChartCard } from "@/components/custom/charts/funnel-chart-card";

const MARKETING_KPIS = [
  {
    label: "Campaign Spend",
    value: "$48,290",
    change: "+12.4%",
    icon: RiMegaphoneLine,
    color: "blue" as const,
  },
  {
    label: "Qualified Leads",
    value: "3,842",
    change: "+18.2%",
    icon: RiUserAddLine,
    color: "lime" as const,
  },
  {
    label: "Avg. CTR",
    value: "4.68%",
    change: "+0.9%",
    icon: RiCursorLine,
    color: "purple" as const,
  },
  {
    label: "Blended ROAS",
    value: "4.2x",
    change: "+0.6x",
    icon: RiFundsLine,
    color: "lime" as const,
  },
];

const CAMPAIGNS = [
  {
    id: "c1",
    name: "Q4 Developer Launch",
    channel: "Search & Docs",
    spend: "$16,400",
    conversions: "1,420",
    roas: "4.8x",
    status: "Active" as const,
  },
  {
    id: "c2",
    name: "BoardUI Pro Retargeting",
    channel: "Social Paid",
    spend: "$11,250",
    conversions: "890",
    roas: "3.9x",
    status: "Active" as const,
  },
  {
    id: "c3",
    name: "AI Starter Kit Showcase",
    channel: "Product Hunt & X",
    spend: "$8,900",
    conversions: "1,012",
    roas: "5.1x",
    status: "Active" as const,
  },
  {
    id: "c4",
    name: "Enterprise Design Systems",
    channel: "LinkedIn ABM",
    spend: "$11,740",
    conversions: "520",
    roas: "2.8x",
    status: "Paused" as const,
  },
];

export default function MarketingDashboardPage() {
  return (
    <AppShell title="Marketing" heading="Marketing & Acquisition" icon={RiMegaphoneLine}>
      <div className="flex flex-col gap-6">
        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {MARKETING_KPIS.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-2-medium text-text-secondary">{kpi.label}</span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-title-2-medium text-text-primary tabular-nums">
                    {kpi.value}
                  </span>
                  <Chip variant="subtle" color={kpi.color}>
                    <RiArrowRightUpLine className="size-3.5" aria-hidden />
                    {kpi.change}
                  </Chip>
                </div>
              </div>
            );
          })}
        </div>

        {/* Funnel + Channel Spend */}
        <div className="grid gap-6 lg:grid-cols-2">
          <FunnelChartCard />
          <BarListCard />
        </div>

        {/* Spend & Conversions Trend */}
        <AreaChartCard />

        {/* Campaigns Table */}
        <section className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
          <div className="flex items-center justify-between gap-2 border-b border-separator-border px-5 py-4">
            <div>
              <h2 className="text-title-3-semibold text-text-primary">Active Campaigns</h2>
              <p className="text-body-2-regular text-text-secondary">
                Channel attribution, spend pacing, and return on ad spend.
              </p>
            </div>
            <Chip variant="subtle" color="blue">
              {CAMPAIGNS.length} campaigns
            </Chip>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start">
              <thead>
                <tr className="border-b border-border-table bg-background-secondary-default text-caption-1-semibold text-text-tertiary">
                  <th className="px-5 py-3 text-start">Campaign</th>
                  <th className="px-4 py-3 text-start">Channel</th>
                  <th className="px-4 py-3 text-end">Spend</th>
                  <th className="px-4 py-3 text-end">Conversions</th>
                  <th className="px-4 py-3 text-end">ROAS</th>
                  <th className="px-5 py-3 text-end">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-table text-body-2-regular">
                {CAMPAIGNS.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-background-secondary-default"
                  >
                    <td className="px-5 py-3.5 text-body-2-medium text-text-primary">
                      {row.name}
                    </td>
                    <td className="px-4 py-3.5 text-text-secondary">{row.channel}</td>
                    <td className="px-4 py-3.5 text-end text-text-primary tabular-nums">
                      {row.spend}
                    </td>
                    <td className="px-4 py-3.5 text-end text-text-secondary tabular-nums">
                      {row.conversions}
                    </td>
                    <td className="px-4 py-3.5 text-end text-body-2-medium text-text-primary tabular-nums">
                      {row.roas}
                    </td>
                    <td className="px-5 py-3.5 text-end">
                      <Chip variant="subtle" color={row.status === "Active" ? "lime" : "gray"}>
                        {row.status}
                      </Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
