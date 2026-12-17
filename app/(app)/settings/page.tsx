import { WorkspaceSettingsForm } from "@/components/modules/dashboard/workspace-settings-form";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const workspace = await getOrCreateDefaultWorkspace();

  return (
    <WorkspaceSettingsForm
      workspaceId={String(workspace._id)}
      initialName={workspace.name}
    />
  );
}
