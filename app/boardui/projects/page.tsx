"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiFolderChartLine,
} from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  DEFAULT_PROJECTS,
  ProjectKanbanBoard,
  type KanbanTicket,
  type ProjectBoardData,
} from "@/components/custom/projects/project-kanban-board";
import { ProjectWorkspace } from "@/components/custom/projects/project-workspace";
import { cx } from "@/utils/cx";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectBoardData[]>(DEFAULT_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(DEFAULT_PROJECTS[0].id);
  const [creating, setCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const handleTicketsChange = (nextTickets: KanbanTicket[]) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? { ...p, tickets: nextTickets } : p)),
    );
  };

  const handleCreateProject = () => {
    const trimmed = newProjectName.trim();
    if (!trimmed) return;
    const prefix = trimmed
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "PRJ";
    const created: ProjectBoardData = {
      id: `proj-${Date.now()}`,
      name: trimmed,
      summary: "New project workspace with drag-and-drop Kanban board, stages, and team access.",
      prefix,
      status: "Planning",
      tickets: [
        {
          id: `t-${Date.now()}-1`,
          key: `${prefix}-101`,
          title: "Define project scope & milestones",
          columnId: "backlog",
          priority: "High",
          assignee: { name: "You", initials: "YO" },
          tokens: "0.0k",
          comments: [],
        },
      ],
    };
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setNewProjectName("");
    setCreating(false);
  };

  return (
    <AppShell
      title="Projects"
      heading="Project Board"
      icon={RiFolderChartLine}
      actions={
        <Button
          variant="secondary"
          size="small"
          leadingIcon={creating ? RiCloseLine : RiAddLine}
          onClick={() => setCreating((v) => !v)}
        >
          {creating ? "Cancel" : "New Project"}
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Inline New Project Creator */}
        {creating && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateProject();
            }}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-border-button-default bg-background-primary-default p-4 shadow-card"
          >
            <Input
              aria-label="New project name"
              placeholder="Project name (e.g. Mobile App v2)…"
              value={newProjectName}
              onChange={(val) => setNewProjectName(val)}
              className="min-w-[220px] flex-1"
              autoFocus
            />
            <Button
              type="submit"
              variant="primary"
              size="small"
              leadingIcon={RiCheckLine}
              isDisabled={newProjectName.trim().length === 0}
            >
              Create Project
            </Button>
          </form>
        )}

        {/* Projects Provider Switcher */}
        <div className="grid gap-3 md:grid-cols-3">
          {projects.map((proj) => {
            const isSelected = proj.id === activeProject.id;
            const doneCount = proj.tickets.filter((t) => t.columnId === "done").length;

            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => setActiveProjectId(proj.id)}
                className={cx(
                  "flex cursor-pointer flex-col gap-2 rounded-2xl border p-4 text-start transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                  isSelected
                    ? "border-accent-500 bg-background-primary-default shadow-card"
                    : "border-border-button-default bg-background-secondary-default hover:bg-background-primary-hover",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-body-medium text-text-primary">
                    {proj.name}
                  </span>
                  <Chip
                    variant="subtle"
                    color={
                      proj.status === "Active"
                        ? "lime"
                        : proj.status === "Review"
                          ? "purple"
                          : "blue"
                    }
                  >
                    {proj.status}
                  </Chip>
                </div>
                <p className="line-clamp-2 text-caption-1-regular text-text-secondary">
                  {proj.summary}
                </p>
                <div className="mt-auto flex items-center justify-between pt-1 text-caption-1-semibold text-text-tertiary tabular-nums">
                  <span>{proj.prefix}</span>
                  <span>
                    {doneCount}/{proj.tickets.length} done
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Reusable Drag-and-Drop Kanban Board for Active Project */}
        <ProjectKanbanBoard
          key={activeProject.id}
          project={activeProject}
          onTicketsChange={handleTicketsChange}
        />

        {/* Project Workspace Tabs synced to Active Project */}
        <ProjectWorkspace
          projectName={activeProject.name}
          projectSummary={activeProject.summary}
        />
      </div>
    </AppShell>
  );
}
