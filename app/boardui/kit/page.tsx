"use client";

import { RiApps2Line } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { BoardUIKitShowcase } from "@/components/custom/kit/boardui-kit-showcase";

export default function BoardUIKitPage() {
  return (
    <AppShell
      title="Individual Components"
      heading="BoardUI Component Kit"
      icon={RiApps2Line}
    >
      <BoardUIKitShowcase />
    </AppShell>
  );
}
