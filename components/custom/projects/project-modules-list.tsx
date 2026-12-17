"use client";

import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Meter } from "@/components/base/meter/meter";
import { cx } from "@/utils/cx";

export interface ProjectModuleItem {
  id: string;
  moduleName: string;
  featureSummary: string;
  owner: string;
  status: "Shipped" | "Active" | "Draft";
  completion: number;
}

const DEFAULT_MODULES: ProjectModuleItem[] = [
  {
    id: "mod-auth",
    moduleName: "Auth & Access",
    featureSummary: "Sign-in, sign-up, OAuth social buttons, and role guards",
    owner: "Sara Hassan",
    status: "Shipped",
    completion: 100,
  },
  {
    id: "mod-analytics",
    moduleName: "Analytics & Charts",
    featureSummary: "KPI stat rows, revenue/orders cards, funnels, and heatmaps",
    owner: "Omar Khalid",
    status: "Active",
    completion: 82,
  },
  {
    id: "mod-agents",
    moduleName: "Agentic Workflows",
    featureSummary: "Streaming chat, thinking indicators, sub-agents, and plan mode",
    owner: "Lina Mansour",
    status: "Active",
    completion: 74,
  },
  {
    id: "mod-files",
    moduleName: "Files & Storage",
    featureSummary: "Folder creation, drag-and-drop uploads, and asset preview",
    owner: "Ziad Adel",
    status: "Draft",
    completion: 45,
  },
];

export interface ProjectModulesListProps {
  modules?: ProjectModuleItem[];
  className?: string;
}

/**
 * Reusable Features & Modules grid for a project workspace.
 */
export function ProjectModulesList({
  modules = DEFAULT_MODULES,
  className,
}: ProjectModulesListProps) {
  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div>
        <h3 className="text-title-3-semibold text-text-primary">Features & Modules</h3>
        <p className="text-body-2-regular text-text-secondary">
          Core functional modules, feature scope, and ownership.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((mod) => (
          <div
            key={mod.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-body-medium text-text-primary">{mod.moduleName}</h4>
                <Chip
                  variant="subtle"
                  color={
                    mod.status === "Shipped"
                      ? "lime"
                      : mod.status === "Active"
                        ? "blue"
                        : "neutral"
                  }
                >
                  {mod.status}
                </Chip>
              </div>
              <p className="text-body-2-regular text-text-secondary">{mod.featureSummary}</p>
            </div>

            <div className="flex flex-col gap-3">
              <Meter
                label="Module readiness"
                value={mod.completion}
                tone={mod.completion === 100 ? "success" : "accent"}
              />
              <div className="flex items-center gap-2">
                <Avatar
                  alt={mod.owner}
                  initials={mod.owner.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                  size="xs"
                />
                <span className="text-caption-1-regular text-text-tertiary">
                  Owner: {mod.owner}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
