"use client";

import { RiGroupLine } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { TeamManagementPanel } from "@/components/custom/team/team-management";

export default function TeamPage() {
  return (
    <AppShell title="Team" heading="Team Management" icon={RiGroupLine}>
      <TeamManagementPanel />
    </AppShell>
  );
}
