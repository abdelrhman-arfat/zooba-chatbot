"use client";

import { useState } from "react";
import { RiLayoutGridLine } from "@remixicon/react";
import {
  AppShell,
  CatalogTierFilter,
  ComponentsCatalog,
  type CatalogTier,
} from "@/components/application/app-shell/app-shell";

export default function ComponentsPage() {
  const [tier, setTier] = useState<CatalogTier>("all");

  return (
    <AppShell
      title="Components and Blocks"
      icon={RiLayoutGridLine}
      columnClassName="max-w-[964px]"
      actions={<CatalogTierFilter tier={tier} onChange={setTier} />}
    >
      <ComponentsCatalog tier={tier} />
    </AppShell>
  );
}
