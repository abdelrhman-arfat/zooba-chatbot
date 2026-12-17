"use client";

import { useState } from "react";
import { RiDashboardLine } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { OrdersChartCard } from "@/components/application/dashboard/orders-chart-card";
import { RevenueChartCard } from "@/components/application/dashboard/revenue-chart-card";
import { StatCards, type StatCardsVariant } from "@/components/application/dashboard/stat-cards";
import { DataTableExample } from "@/components/application/data-table/data-table";
import { ImportantAlertsCard } from "@/components/application/medical/important-alerts-card";
import { PatientInfoCard } from "@/components/application/medical/patient-info-card";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";

export default function DashboardPage() {
  const [kpiVariant, setKpiVariant] = useState<StatCardsVariant>("plain");

  return (
    <AppShell
      title="Dashboard"
      heading="Overview"
      icon={RiDashboardLine}
      actions={
        <SegmentedControl
          aria-label="KPI style"
          selectedKeys={[kpiVariant]}
          onSelectionChange={(keys) => {
            const [key] = keys;
            if (key !== undefined) setKpiVariant(String(key) as StatCardsVariant);
          }}
        >
          <SegmentedControlItem id="plain">Plain KPIs</SegmentedControlItem>
          <SegmentedControlItem id="footer">Footer KPIs</SegmentedControlItem>
          <SegmentedControlItem id="sparkline">Sparklines</SegmentedControlItem>
        </SegmentedControl>
      }
    >
      <div className="flex flex-col gap-6">
        <StatCards variant={kpiVariant} />

        <div className="grid gap-6 lg:grid-cols-2">
          <RevenueChartCard />
          <OrdersChartCard />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <ImportantAlertsCard />
          <PatientInfoCard />
        </div>

        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-title-2-medium text-text-primary">Recent orders</h2>
            <p className="text-body-regular text-text-secondary">
              TanStack-powered table with sorting, row selection, search, and pagination.
            </p>
          </div>
          <DataTableExample />
        </section>
      </div>
    </AppShell>
  );
}
