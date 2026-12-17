"use client";

import { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { RiDownloadLine, RiFileCodeLine } from "@remixicon/react";
import { ButtonLink } from "@/components/base/buttons/button";
import { CustomersTable } from "@/components/modules/customers/customers-table";
import type { SerializedCustomer } from "@/lib/services/customer.service";

interface CustomersListResponse {
  items: SerializedCustomer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Client workspace for browsing, searching, and exporting CRM customers.
 */
export function CustomersWorkspace() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["customers", { search, page }],
    queryFn: async () => {
      const response = await axios.get<CustomersListResponse>(
        "/api/customers",
        {
          params: {
            q: search.trim() || undefined,
            page,
            limit: 20,
          },
        }
      );
      return response.data;
    },
  });

  const exportParams = new URLSearchParams();
  if (search.trim()) exportParams.set("q", search.trim());

  const csvUrl = `/api/customers/export?format=csv&${exportParams.toString()}`;
  const jsonUrl = `/api/customers/export?format=json&${exportParams.toString()}`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-2-medium text-text-primary">Customers</h1>
          <p className="text-body-regular text-text-secondary">
            View customer profiles, saved addresses, order history, and export CRM records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink
            href={csvUrl}
            variant="secondary"
            size="small"
            leadingIcon={RiDownloadLine}
          >
            Export CSV
          </ButtonLink>
          <ButtonLink
            href={jsonUrl}
            variant="secondary"
            size="small"
            leadingIcon={RiFileCodeLine}
          >
            Export JSON
          </ButtonLink>
        </div>
      </header>

      <CustomersTable
        customers={data?.items ?? []}
        total={data?.total ?? 0}
        page={data?.page ?? page}
        totalPages={data?.totalPages ?? 1}
        isLoading={isLoading}
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onPageChange={setPage}
      />
    </div>
  );
}
