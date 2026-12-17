"use client";

import { useState } from "react";
import { RiNotification3Line, RiSearchLine, RiSettings3Line, RiSparkling2Line } from "@remixicon/react";
import { AgentProgress } from "@/components/application/agent-progress/agent-progress";
import { TaskList } from "@/components/application/task-list/task-list";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { SettingsModal } from "@/components/application/settings/settings-modal";
import { Button } from "@/components/base/buttons/button";
import { toast } from "@/components/base/toast/toast";
import { AgentComposerPanel } from "@/components/custom/agent/agent-composer-panel";
import { AgentLimitsCard } from "@/components/custom/agent/agent-limits-card";
import { AgentPhasesLog } from "@/components/custom/agent/agent-phases-log";
import { AgentPlanQuestionnaire } from "@/components/custom/agent/agent-plan-questionnaire";
import { AgentThinkingShowcase } from "@/components/custom/agent/agent-thinking-showcase";
import { AgentWebSearchCard } from "@/components/custom/agent/agent-web-search-card";
import { MultiAgentChat } from "@/components/custom/agent/multi-agent-chat";
import { SubAgentsPanel } from "@/components/custom/agent/sub-agents-panel";
import { TaskProgressChat } from "@/components/custom/agent/task-progress-chat";

export default function AgenticLabPage() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <AppShell
      title="Agentic Lab"
      heading="Agentic UI & Sub-Agents"
      icon={RiSparkling2Line}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiNotification3Line}
            onClick={() =>
              toast.success("Agent ready", {
                description: "All BoardUI agentic primitives are active.",
              })
            }
          >
            Trigger Toast
          </Button>
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiSettings3Line}
            onClick={() => setSettingsOpen(true)}
          >
            Settings Modal
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <MultiAgentChat />
        <div className="grid gap-6 lg:grid-cols-2">
          <TaskList
            tasks={[
              {
                title: "Synced BoardUI agentic components",
                runningTitle: "Syncing BoardUI agentic components",
                icon: RiSearchLine,
                status: "completed",
                steps: [
                  { label: "Extracted reusable", chips: [{ label: "task-list.tsx" }] },
                  { label: "Extracted reusable", chips: [{ label: "agent-progress.tsx" }] },
                  { label: "Updated model catalog with 9 providers" },
                ],
              },
            ]}
          />
          <AgentProgress
            modelName="Claude 4.5 Sonnet"
            tasks={[
              { id: "1", title: "Parsed prompt intent", detail: "Intent", status: "completed" },
              { id: "2", title: "Resolved provider & model", detail: "Context", status: "completed" },
              { id: "3", title: "Streaming verified response", detail: "Output", status: "running" },
            ]}
          />
        </div>
        <TaskProgressChat />
        <SubAgentsPanel />
        <AgentThinkingShowcase />
        <AgentPhasesLog />
        <AgentComposerPanel />
        <AgentPlanQuestionnaire />

        <div className="grid gap-6 lg:grid-cols-2">
          <AgentWebSearchCard />
          <AgentLimitsCard />
        </div>
      </div>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </AppShell>
  );
}
