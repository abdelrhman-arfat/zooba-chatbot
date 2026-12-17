"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiArrowLeftLine,
  RiBankCardLine,
  RiCheckDoubleLine,
  RiFileCopyLine,
  RiLinkM,
  RiMessage3Line,
  RiUserLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button, ButtonLink } from "@/components/base/buttons/button";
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
import {
  formatMoney,
  getOrderStatusColor,
  getPaymentStatusColor,
} from "@/components/modules/orders/orders-table";
import type { OrderStatus } from "@/lib/db/models/order.model";
import type { SerializedOrderDetails } from "@/lib/services/order.service";

export interface OrderDetailsViewProps {
  orderId: string;
}

/**
 * Displays full order details, payment controls, status selector, chat session link, and webhooks.
 */
export function OrderDetailsView({ orderId }: OrderDetailsViewProps) {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const response = await axios.get<{ order: SerializedOrderDetails }>(
        `/api/orders/${orderId}`
      );
      return response.data.order;
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (status: OrderStatus) => {
      await axios.patch(`/api/orders/${orderId}/status`, { status });
    },
    onSuccess: () => {
      toast.success("Order status updated");
      void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => {
      toast.error("Failed to update order status");
    },
  });

  const paymentLinkMutation = useMutation({
    mutationFn: async () => {
      const response = await axios.post<{ paymentUrl?: string }>(
        `/api/orders/${orderId}/payment-link`
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Payment URL issued");
      void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      const message =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Failed to issue payment link";
      toast.error(message);
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async () => {
      await axios.post(`/api/orders/${orderId}/mark-paid`);
    },
    onSuccess: () => {
      toast.success("Order marked as PAID");
      void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => {
      toast.error("Failed to mark order as paid");
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <p className="text-headline-medium text-text-primary">Order not found</p>
        <ButtonLink href="/orders" variant="secondary" leadingIcon={RiArrowLeftLine}>
          Back to Orders
        </ButtonLink>
      </div>
    );
  }

  const order = data;
  const itemRows = order.items.map((item, idx) => ({
    ...item,
    id: `${order.orderId}-item-${idx}`,
  }));

  const street =
    typeof order.shippingAddress.street === "string"
      ? order.shippingAddress.street
      : "";
  const city =
    typeof order.shippingAddress.city === "string"
      ? order.shippingAddress.city
      : "";
  const notes =
    typeof order.shippingAddress.notes === "string"
      ? order.shippingAddress.notes
      : "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <ButtonLink
            href="/orders"
            variant="ghost"
            size="small"
            leadingIcon={RiArrowLeftLine}
            className="w-fit"
          >
            Back to Orders
          </ButtonLink>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-title-2-medium text-text-primary">
              {order.orderNumber}
            </h1>
            <Chip variant="caption" color={getOrderStatusColor(order.status)}>
              {order.status}
            </Chip>
            <Chip
              variant="caption"
              color={getPaymentStatusColor(order.paymentStatus)}
            >
              {order.paymentStatus}
            </Chip>
          </div>
          <p className="text-caption-1-regular text-text-secondary">
            Created {new Date(order.createdAt).toLocaleString()} · Source: {order.source}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Order status"
            selectedKey={order.status}
            onSelectionChange={(key) => {
              if (key) {
                statusMutation.mutate(key as OrderStatus);
              }
            }}
            size="sm"
            className="w-40"
          >
            <SelectItem id="PENDING">Pending</SelectItem>
            <SelectItem id="CONFIRMED">Confirmed</SelectItem>
            <SelectItem id="PROCESSING">Processing</SelectItem>
            <SelectItem id="SHIPPED">Shipped</SelectItem>
            <SelectItem id="DELIVERED">Delivered</SelectItem>
            <SelectItem id="CANCELLED">Cancelled</SelectItem>
          </Select>

          {order.paymentStatus !== "PAID" && (
            <>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiLinkM}
                disabled={paymentLinkMutation.isPending}
                onClick={() => paymentLinkMutation.mutate()}
              >
                {order.paymentUrl ? "Refresh Payment Link" : "Issue Payment Link"}
              </Button>
              <Button
                variant="primary"
                size="small"
                leadingIcon={RiCheckDoubleLine}
                disabled={markPaidMutation.isPending}
                onClick={() => markPaidMutation.mutate()}
              >
                Mark Paid
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 lg:col-span-2">
          <h2 className="text-headline-medium text-text-primary">Order Items</h2>
          <Table aria-label="Order items">
            <TableHeader>
              <TableColumn isRowHeader>Item</TableColumn>
              <TableColumn>Type</TableColumn>
              <TableColumn>Qty</TableColumn>
              <TableColumn>Unit Price</TableColumn>
              <TableColumn className="text-end">Line Total</TableColumn>
            </TableHeader>
            <TableBody items={itemRows}>
              {(item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-body-medium text-text-primary">
                        {item.name}
                      </span>
                      {(item.variantName || item.sku) && (
                        <span className="text-caption-1-regular text-text-tertiary">
                          {[item.variantName, item.sku ? `SKU: ${item.sku}` : ""]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip variant="caption" color="neutral">
                      {item.itemType}
                    </Chip>
                  </TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>
                    {formatMoney(item.unitPrice, order.currency)}
                  </TableCell>
                  <TableCell className="text-end text-body-medium text-text-primary">
                    {formatMoney(item.lineTotal, order.currency)}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <div className="flex flex-col gap-1.5 border-t border-separator-border pt-4 text-end">
            <div className="flex justify-end gap-6 text-body-regular text-text-secondary">
              <span>Subtotal</span>
              <span>{formatMoney(order.subtotal, order.currency)}</span>
            </div>
            <div className="flex justify-end gap-6 text-body-regular text-text-secondary">
              <span>Delivery Fee</span>
              <span>{formatMoney(order.deliveryFee, order.currency)}</span>
            </div>
            <div className="flex justify-end gap-6 text-headline-medium text-text-primary">
              <span>Total</span>
              <span>{formatMoney(order.total, order.currency)}</span>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-headline-medium text-text-primary">Customer</h2>
              <ButtonLink
                href={`/customers/${order.customerId}`}
                variant="ghost"
                size="small"
                leadingIcon={RiUserLine}
              >
                Profile
              </ButtonLink>
            </div>
            <div className="flex flex-col gap-1 text-body-regular text-text-secondary">
              <p className="text-body-medium text-text-primary">
                {order.customerSnapshot.name}
              </p>
              <p>{order.customerSnapshot.phone}</p>
              {order.customerSnapshot.email && (
                <p>{order.customerSnapshot.email}</p>
              )}
            </div>
            <div className="border-t border-separator-border pt-3 text-body-regular text-text-secondary">
              <p className="text-caption-1-semibold text-text-tertiary">
                Delivery Address
              </p>
              <p>{[street, city].filter(Boolean).join(", ") || "—"}</p>
              {notes && (
                <p className="mt-1 text-caption-1-regular text-text-tertiary">
                  Notes: {notes}
                </p>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
            <div className="flex items-center gap-2">
              <RiBankCardLine
                className="size-4 text-foreground-icon-secondary"
                aria-hidden="true"
              />
              <h2 className="text-headline-medium text-text-primary">Payment</h2>
            </div>
            <div className="flex items-center justify-between text-body-regular">
              <span className="text-text-secondary">Status</span>
              <Chip
                variant="caption"
                color={getPaymentStatusColor(order.paymentStatus)}
              >
                {order.paymentStatus}
              </Chip>
            </div>
            {order.paidAt && (
              <div className="flex items-center justify-between text-caption-1-regular text-text-secondary">
                <span>Paid At</span>
                <span>{new Date(order.paidAt).toLocaleString()}</span>
              </div>
            )}
            {order.paymentUrl && order.paymentStatus !== "PAID" && (
              <div className="flex flex-col gap-2 rounded-xl bg-background-secondary-default p-3">
                <p className="truncate text-caption-1-regular text-text-secondary">
                  {order.paymentUrl}
                </p>
                <Button
                  size="small"
                  variant="secondary"
                  leadingIcon={RiFileCopyLine}
                  onClick={() => {
                    void navigator.clipboard.writeText(order.paymentUrl ?? "");
                    toast.success("Payment URL copied");
                  }}
                >
                  Copy Payment Link
                </Button>
              </div>
            )}
            {order.chatSessionId && (
              <div className="flex items-center justify-between border-t border-separator-border pt-3 text-caption-1-regular text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <RiMessage3Line className="size-3.5" aria-hidden="true" />
                  Chat Session
                </span>
                <span className="font-mono text-text-primary">
                  {order.chatSessionId.slice(-8)}
                </span>
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h2 className="text-headline-medium text-text-primary">
          Webhook Deliveries
        </h2>
        {order.webhookDeliveries.length === 0 ? (
          <p className="text-body-regular text-text-secondary">
            No webhook deliveries recorded for this order yet.
          </p>
        ) : (
          <Table aria-label="Order webhook deliveries">
            <TableHeader>
              <TableColumn isRowHeader>Event</TableColumn>
              <TableColumn>Endpoint</TableColumn>
              <TableColumn>Status</TableColumn>
              <TableColumn>Attempts</TableColumn>
              <TableColumn>Created</TableColumn>
            </TableHeader>
            <TableBody items={order.webhookDeliveries}>
              {(delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell>{delivery.eventType}</TableCell>
                  <TableCell className="max-w-xs truncate text-caption-1-regular text-text-secondary">
                    {delivery.requestUrl}
                  </TableCell>
                  <TableCell>
                    <Chip
                      variant="caption"
                      color={
                        delivery.status === "DELIVERED"
                          ? "lime"
                          : delivery.status === "FAILED"
                          ? "rose"
                          : "yellow"
                      }
                    >
                      {delivery.status}
                    </Chip>
                  </TableCell>
                  <TableCell>{delivery.attempt}</TableCell>
                  <TableCell className="text-caption-1-regular text-text-secondary">
                    {new Date(delivery.createdAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
