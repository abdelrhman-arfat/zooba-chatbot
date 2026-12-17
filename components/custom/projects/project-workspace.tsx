"use client";

import { Chip } from "@/components/base/badges/chip";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { FilesManagerPanel } from "@/components/custom/files/files-manager";
import { ProjectModulesList } from "@/components/custom/projects/project-modules-list";
import { ProjectStagesPhases } from "@/components/custom/projects/project-stages-phases";
import { TeamManagementPanel } from "@/components/custom/team/team-management";
import { cx } from "@/utils/cx";

export interface ProjectWorkspaceProps {
  projectName?: string;
  projectSummary?: string;
  className?: string;
}

/**
 * Reusable Project Workspace combining Stages, Phases, Features, Modules,
 * Files & Folders, and Team management in one tabbed BoardUI layout.
 */
export function ProjectWorkspace({
  projectName = "BoardUI Design System Kit",
  projectSummary = "Unified workspace for stages, phases, feature modules, uploaded files, and team access.",
  className,
}: ProjectWorkspaceProps) {
  return (
    <div className={cx("flex flex-col gap-6", className)}>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-title-2-medium text-text-primary">{projectName}</h2>
            <Chip variant="subtle" color="lime">
              Active
            </Chip>
          </div>
          <p className="text-body-regular text-text-secondary">{projectSummary}</p>
        </div>
        <div className="flex items-center gap-2">
          <Chip variant="subtle" color="blue">4 Phases</Chip>
          <Chip variant="subtle" color="purple">4 Modules</Chip>
        </div>
      </section>

      <Tabs defaultSelectedKey="stages" className="flex flex-col gap-6">
        <TabList aria-label="Project sections">
          <Tab id="stages">Stages & Phases</Tab>
          <Tab id="modules">Features & Modules</Tab>
          <Tab id="files">Files & Folders</Tab>
          <Tab id="team">Team</Tab>
        </TabList>

        <TabPanel id="stages">
          <ProjectStagesPhases />
        </TabPanel>

        <TabPanel id="modules">
          <ProjectModulesList />
        </TabPanel>

        <TabPanel id="files">
          <FilesManagerPanel />
        </TabPanel>

        <TabPanel id="team">
          <TeamManagementPanel />
        </TabPanel>
      </Tabs>
    </div>
  );
}
