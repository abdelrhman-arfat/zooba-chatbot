"use client";

import { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { RiDownloadLine, RiFileCodeLine } from "@remixicon/react";
import { ButtonLink } from "@/components/base/buttons/button";
import { OrdersTable } from "@/components/modules/orders/orders-table";
import type { OrderStatus, PaymentStatus } from "@/lib/db/models/order.model";
import type { SerializedOrderSummary } from "@/lib/services/order.service";

interface OrdersListResponse {
  items: SerializedOrderSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Client workspace for browsing, filtering, and exporting orders.
 */
export function OrdersWorkspace() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<
    "all" | PaymentStatus
  >("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: [
      "orders",
      { search, statusFilter, paymentStatusFilter, fromDate, toDate, page },
    ],
    queryFn: async () => {
      const response = await axios.get<OrdersListResponse>("/api/orders", {
        params: {
          q: search.trim() || undefined,
          status: statusFilter === "all" ? undefined : statusFilter,
          paymentStatus:
            paymentStatusFilter === "all" ? undefined : paymentStatusFilter,
          from: fromDate || undefined,
          to: toDate || undefined,
          page,
          limit: 20,
        },
      });
      return response.data;
    },
  });

  const exportParams = new URLSearchParams();
  if (search.trim()) exportParams.set("q", search.trim());
  if (statusFilter !== "all") exportParams.set("status", statusFilter);
  if (paymentStatusFilter !== "all") {
    exportParams.set("paymentStatus", paymentStatusFilter);
  }
  if (fromDate) exportParams.set("from", fromDate);
  if (toDate) exportParams.set("to", toDate);

  const csvUrl = `/api/orders/export?format=csv&${exportParams.toString()}`;
  const jsonUrl = `/api/orders/export?format=json&${exportParams.toString()}`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-2-medium text-text-primary">Orders</h1>
          <p className="text-body-regular text-text-secondary">
            Track confirmed orders, payment status, fulfillment progress, and export records.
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

      <OrdersTable
        orders={data?.items ?? []}
        total={data?.total ?? 0}
        page={data?.page ?? page}
        totalPages={data?.totalPages ?? 1}
        isLoading={isLoading}
        search={search}
        statusFilter={statusFilter}
        paymentStatusFilter={paymentStatusFilter}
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
        onPaymentStatusFilterChange={(value) => {
          setPaymentStatusFilter(value);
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
