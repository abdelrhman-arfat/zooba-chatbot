"use client";

import {
  RiHeartPulseLine,
  RiMoonClearLine,
  RiPulseLine,
  RiWalkLine,
} from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { ImportantAlertsCard } from "@/components/application/medical/important-alerts-card";
import { PatientInfoCard } from "@/components/application/medical/patient-info-card";
import { AreaChartCard } from "@/components/custom/charts/area-chart-card";
import { BarListCard } from "@/components/custom/charts/bar-list-card";
import { Chip } from "@/components/base/badges/chip";
import { ProgressBar } from "@/components/base/progress/progress";

const VITALS = [
  {
    label: "Resting Heart Rate",
    value: "64 bpm",
    delta: "-3 bpm vs last wk",
    icon: RiHeartPulseLine,
    tone: "lime" as const,
  },
  {
    label: "Daily Steps",
    value: "9,420",
    delta: "94% of 10k goal",
    icon: RiWalkLine,
    tone: "blue" as const,
  },
  {
    label: "Sleep Score",
    value: "86 / 100",
    delta: "7h 42m avg",
    icon: RiMoonClearLine,
    tone: "purple" as const,
  },
  {
    label: "Blood Oxygen (SpO₂)",
    value: "98%",
    delta: "Optimal range",
    icon: RiPulseLine,
    tone: "lime" as const,
  },
];

const BIOMARKERS = [
  { name: "Sleep Recovery", score: 86, target: "Target 85%" },
  { name: "Cardio Fitness (VO₂)", score: 78, target: "48 mL/kg/min" },
  { name: "Hydration Index", score: 91, target: "2.6 L / day" },
  { name: "Stress Balance", score: 74, target: "Low strain" },
];

export default function MedicalProfilePage() {
  return (
    <AppShell title="Medical Profile" heading="Patient Health Overview" icon={RiHeartPulseLine}>
      <div className="flex flex-col gap-6">
        {/* Top vitals strip */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {VITALS.map((vital) => {
            const Icon = vital.icon;
            return (
              <div
                key={vital.label}
                className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-2-medium text-text-secondary">{vital.label}</span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-title-2-medium text-text-primary tabular-nums">
                    {vital.value}
                  </span>
                  <Chip variant="subtle" color={vital.tone}>
                    {vital.delta}
                  </Chip>
                </div>
              </div>
            );
          })}
        </div>

        {/* Core Patient Info + Important Alerts */}
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <PatientInfoCard className="h-auto" />
          <ImportantAlertsCard className="h-[330px]" />
        </div>

        {/* Biomarker meters + Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-title-3-semibold text-text-primary">Weekly Health Targets</h2>
              <Chip variant="subtle" color="blue">
                Synced wearable
              </Chip>
            </div>
            <div className="flex flex-col gap-4">
              {BIOMARKERS.map((item) => (
                <div key={item.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-body-2-medium">
                    <span className="text-text-primary">{item.name}</span>
                    <span className="text-text-tertiary tabular-nums">
                      {item.score}% · {item.target}
                    </span>
                  </div>
                  <ProgressBar aria-label={item.name} value={item.score} />
                </div>
              ))}
            </div>
          </section>

          <BarListCard />
        </div>

        <AreaChartCard />
      </div>
    </AppShell>
  );
}
