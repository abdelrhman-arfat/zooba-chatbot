import { DashboardOverview } from "@/components/modules/dashboard/dashboard-overview";
import { getDashboardSummary } from "@/lib/services/dashboard.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const workspace = await getOrCreateDefaultWorkspace();
  const summary = await getDashboardSummary(String(workspace._id));

  return <DashboardOverview workspaceName={workspace.name} summary={summary} />;
}
