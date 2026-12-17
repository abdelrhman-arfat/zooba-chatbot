"use client";

import { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { TicketsTable } from "@/components/modules/support/tickets-table";
import type { TicketPriority, TicketStatus } from "@/lib/db/models/support-ticket.model";
import type { SerializedSupportTicketSummary } from "@/lib/services/support.service";

interface SupportTicketsListResponse {
  items: SerializedSupportTicketSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Client workspace for browsing, searching, and filtering support tickets.
 */
export function SupportWorkspace() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TicketStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TicketPriority>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: [
      "support-tickets",
      { search, statusFilter, priorityFilter, fromDate, toDate, page },
    ],
    queryFn: async () => {
      const response = await axios.get<SupportTicketsListResponse>(
        "/api/support/tickets",
        {
          params: {
            q: search.trim() || undefined,
            status: statusFilter === "all" ? undefined : statusFilter,
            priority: priorityFilter === "all" ? undefined : priorityFilter,
            from: fromDate || undefined,
            to: toDate || undefined,
            page,
            limit: 20,
          },
        }
      );
      return response.data;
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title-2-medium text-text-primary">Support Tickets</h1>
        <p className="text-body-regular text-text-secondary">
          Review escalated customer conversations, post public replies or internal notes, and manage ticket resolution.
        </p>
      </header>

      <TicketsTable
        tickets={data?.items ?? []}
        total={data?.total ?? 0}
        page={data?.page ?? page}
        totalPages={data?.totalPages ?? 1}
        isLoading={isLoading}
        search={search}
        statusFilter={statusFilter}
        priorityFilter={priorityFilter}
        fromDate={fromDate}
        toDate={toDate}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onStatusFilterChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        onPriorityFilterChange={(value) => {
          setPriorityFilter(value);
          setPage(1);
        }}
        onFromDateChange={(value) => {
          setFromDate(value);
          setPage(1);
        }}
        onToDateChange={(value) => {
          setToDate(value);
          setPage(1);
        }}
        onPageChange={setPage}
      />
    </div>
  );
}
