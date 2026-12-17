"use client";

import { RiTableLine } from "@remixicon/react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { DataTableExample } from "@/components/application/data-table/data-table";
import { DataGridExample } from "@/components/application/docs/examples/data-grid-example";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";

export default function TablesPage() {
  return (
    <AppShell title="Tables & Grid" heading="Tables & Spreadsheet Grid" icon={RiTableLine}>
      <Tabs defaultSelectedKey="data-table" className="flex flex-col gap-6">
        <TabList aria-label="Table views">
          <Tab id="data-table">Data Table (TanStack)</Tab>
          <Tab id="data-grid">Data Grid (Spreadsheet)</Tab>
        </TabList>

        <TabPanel id="data-table" className="flex flex-col gap-4">
          <p className="text-body-regular text-text-secondary">
            Sortable columns, row selection, status chips, and pagination built on React Aria Table + TanStack Table.
          </p>
          <DataTableExample />
        </TabPanel>

        <TabPanel id="data-grid" className="flex flex-col gap-4">
          <p className="text-body-regular text-text-secondary">
            Virtualized spreadsheet with editable cells, range selection, filters, resizable columns, undo/redo, and CSV export.
          </p>
          <DataGridExample />
        </TabPanel>
      </Tabs>
    </AppShell>
  );
}
