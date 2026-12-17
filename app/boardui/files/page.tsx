"use client";

import { RiFolder3Line } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { FilesManagerPanel } from "@/components/custom/files/files-manager";

export default function FilesPage() {
  return (
    <AppShell title="Files" heading="Folders & Uploaded Files" icon={RiFolder3Line}>
      <FilesManagerPanel />
    </AppShell>
  );
}
