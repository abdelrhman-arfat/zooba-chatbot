"use client";

import { RiBarChartBoxLine } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { OrdersChartCard } from "@/components/application/dashboard/orders-chart-card";
import { RevenueChartCard } from "@/components/application/dashboard/revenue-chart-card";
import { AreaChartCard } from "@/components/custom/charts/area-chart-card";
import { BarListCard } from "@/components/custom/charts/bar-list-card";
import { FunnelChartCard } from "@/components/custom/charts/funnel-chart-card";
import { HeatmapChartCard } from "@/components/custom/charts/heatmap-chart-card";
import { LineChartCard } from "@/components/custom/charts/line-chart-card";

export default function ChartsPage() {
  return (
    <AppShell title="Charts" heading="Analytics & Chart Cards" icon={RiBarChartBoxLine}>
      <div className="flex flex-col gap-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <RevenueChartCard />
          <OrdersChartCard />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <AreaChartCard />
          <LineChartCard />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <BarListCard />
          <FunnelChartCard />
        </div>

        <HeatmapChartCard />
      </div>
    </AppShell>
  );
}
