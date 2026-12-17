"use client";

import { RiEyeLine, RiFileList3Line } from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { Pagination } from "@/components/base/pagination/pagination";
import { SearchField } from "@/components/base/search-field/search-field";
import { Select, SelectItem } from "@/components/base/select/select";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import type { OrderStatus, PaymentStatus } from "@/lib/db/models/order.model";
import type { SerializedOrderSummary } from "@/lib/services/order.service";

export interface OrdersTableProps {
  orders: SerializedOrderSummary[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  statusFilter: "all" | OrderStatus;
  paymentStatusFilter: "all" | PaymentStatus;
  fromDate: string;
  toDate: string;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: "all" | OrderStatus) => void;
  onPaymentStatusFilterChange: (value: "all" | PaymentStatus) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onPageChange: (page: number) => void;
}

export function getOrderStatusColor(status: OrderStatus): ChipColor {
  switch (status) {
    case "DELIVERED":
      return "lime";
    case "CONFIRMED":
    case "SHIPPED":
      return "blue";
    case "PROCESSING":
      return "cyan";
    case "CANCELLED":
      return "rose";
    default:
      return "yellow";
  }
}

export function getPaymentStatusColor(status: PaymentStatus): ChipColor {
  switch (status) {
    case "PAID":
      return "lime";
    case "PENDING":
      return "yellow";
    case "FAILED":
      return "rose";
    default:
      return "neutral";
  }
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/**
 * Displays paginated workspace orders with search, status/payment/date filters, and details link.
 */
export function OrdersTable({
  orders,
  total,
  page,
  totalPages,
  isLoading,
  search,
  statusFilter,
  paymentStatusFilter,
  fromDate,
  toDate,
  onSearchChange,
  onStatusFilterChange,
  onPaymentStatusFilterChange,
  onFromDateChange,
  onToDateChange,
  onPageChange,
}: OrdersTableProps) {
  const rows = orders.map((order) => ({ ...order, id: order.orderId }));

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchField
          aria-label="Search orders"
          placeholder="Search order #, customer, or phone..."
          value={search}
          onChange={onSearchChange}
          className="w-full lg:max-w-xs"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by order status"
            selectedKey={statusFilter}
            onSelectionChange={(key) =>
              onStatusFilterChange((key as "all" | OrderStatus) ?? "all")
            }
            size="sm"
            className="w-40"
          >
            <SelectItem id="all">All statuses</SelectItem>
            <SelectItem id="PENDING">Pending</SelectItem>
            <SelectItem id="CONFIRMED">Confirmed</SelectItem>
            <SelectItem id="PROCESSING">Processing</SelectItem>
            <SelectItem id="SHIPPED">Shipped</SelectItem>
            <SelectItem id="DELIVERED">Delivered</SelectItem>
            <SelectItem id="CANCELLED">Cancelled</SelectItem>
          </Select>

          <Select
            aria-label="Filter by payment status"
            selectedKey={paymentStatusFilter}
            onSelectionChange={(key) =>
              onPaymentStatusFilterChange((key as "all" | PaymentStatus) ?? "all")
            }
            size="sm"
            className="w-40"
          >
            <SelectItem id="all">All payments</SelectItem>
            <SelectItem id="UNPAID">Unpaid</SelectItem>
            <SelectItem id="PENDING">Pending</SelectItem>
            <SelectItem id="PAID">Paid</SelectItem>
            <SelectItem id="FAILED">Failed</SelectItem>
          </Select>

          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            className="h-9 rounded-lg border border-border-button-default bg-background-primary-default px-2.5 text-body-regular text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          />

          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            className="h-9 rounded-lg border border-border-button-default bg-background-primary-default px-2.5 text-body-regular text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-separator-border bg-background-secondary-default px-6 py-12 text-center">
          <p className="text-body-medium text-text-primary">No orders found</p>
          <p className="max-w-md text-body-regular text-text-secondary">
            Orders confirmed through the AI agent or API will appear here with
            payment status and fulfillment tracking.
          </p>
        </div>
      ) : (
        <Table aria-label="Orders list">
          <TableHeader>
            <TableColumn isRowHeader>Order</TableColumn>
            <TableColumn>Customer</TableColumn>
            <TableColumn>Items</TableColumn>
            <TableColumn>Total</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Payment</TableColumn>
            <TableColumn>Created</TableColumn>
            <TableColumn className="text-end">Actions</TableColumn>
          </TableHeader>
          <TableBody items={rows}>
            {(order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-secondary">
                      <RiFileList3Line className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-body-medium text-text-primary">
                        {order.orderNumber}
                      </span>
                      <span className="text-caption-1-regular text-text-tertiary">
                        {order.source}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-body-medium text-text-primary">
                      {order.customerSnapshot.name}
                    </span>
                    <span className="text-caption-1-regular text-text-tertiary">
                      {order.customerSnapshot.phone}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-body-regular text-text-secondary">
                    {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-body-medium text-text-primary">
                    {formatMoney(order.total, order.currency)}
                  </span>
                </TableCell>
                <TableCell>
                  <Chip variant="caption" color={getOrderStatusColor(order.status)}>
                    {order.status}
                  </Chip>
                </TableCell>
                <TableCell>
                  <Chip
                    variant="caption"
                    color={getPaymentStatusColor(order.paymentStatus)}
                  >
                    {order.paymentStatus}
                  </Chip>
                </TableCell>
                <TableCell>
                  <span className="text-caption-1-regular text-text-secondary">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                </TableCell>
                <TableCell className="text-end">
                  <ButtonLink
                    href={`/orders/${order.orderId}`}
                    size="small"
                    variant="ghost"
                    leadingIcon={RiEyeLine}
                  >
                    View
                  </ButtonLink>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}

      {total > 0 && (
        <div className="flex flex-col gap-3 border-t border-separator-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption-1-regular text-text-secondary">
            Showing {rows.length} of {total} orders
          </p>
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={onPageChange}
          />
        </div>
      )}
    </section>
  );
}
