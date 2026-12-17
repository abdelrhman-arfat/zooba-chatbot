import type { ReactNode } from "react";
import { AppShellFrame } from "@/components/modules/dashboard/app-shell-frame";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const workspace = await getOrCreateDefaultWorkspace();

  return <AppShellFrame workspaceName={workspace.name}>{children}</AppShellFrame>;
}
