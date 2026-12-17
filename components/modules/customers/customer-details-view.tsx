"use client";

import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import {
  RiArrowLeftLine,
  RiEyeLine,
  RiMapPinLine,
  RiTicketLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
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
import type { OrderStatus, PaymentStatus } from "@/lib/db/models/order.model";
import type { SerializedCustomerDetails } from "@/lib/services/customer.service";

export interface CustomerDetailsViewProps {
  customerId: string;
}

/**
 * Displays customer profile, saved addresses, order history, and support tickets.
 */
export function CustomerDetailsView({ customerId }: CustomerDetailsViewProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["customer", customerId],
    queryFn: async () => {
      const response = await axios.get<{
        customer: SerializedCustomerDetails;
      }>(`/api/customers/${customerId}`);
      return response.data.customer;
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
        <p className="text-headline-medium text-text-primary">
          Customer not found
        </p>
        <ButtonLink
          href="/customers"
          variant="secondary"
          leadingIcon={RiArrowLeftLine}
        >
          Back to Customers
        </ButtonLink>
      </div>
    );
  }

  const customer = data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <ButtonLink
          href="/customers"
          variant="ghost"
          size="small"
          leadingIcon={RiArrowLeftLine}
          className="w-fit"
        >
          Back to Customers
        </ButtonLink>
        <h1 className="text-title-2-medium text-text-primary">
          {customer.name}
        </h1>
        <p className="text-body-regular text-text-secondary">
          {customer.phone}
          {customer.email ? ` · ${customer.email}` : ""} · Member since{" "}
          {new Date(customer.createdAt).toLocaleDateString()}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
          <div className="flex items-center gap-2">
            <RiMapPinLine
              className="size-4 text-foreground-icon-secondary"
              aria-hidden="true"
            />
            <h2 className="text-headline-medium text-text-primary">
              Saved Addresses
            </h2>
          </div>
          {customer.addresses.length === 0 ? (
            <p className="text-body-regular text-text-secondary">
              No saved addresses yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {customer.addresses.map((addr, index) => (
                <li
                  key={index}
                  className="rounded-xl bg-background-secondary-default p-3 text-body-regular text-text-primary"
                >
                  <p>{addr.street}</p>
                  <p className="text-caption-1-regular text-text-secondary">
                    {[addr.city, addr.country, addr.postalCode]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 lg:col-span-2">
          <h2 className="text-headline-medium text-text-primary">
            Orders ({customer.orders.length})
          </h2>
          {customer.orders.length === 0 ? (
            <p className="text-body-regular text-text-secondary">
              No orders placed yet.
            </p>
          ) : (
            <Table aria-label="Customer orders">
              <TableHeader>
                <TableColumn isRowHeader>Order #</TableColumn>
                <TableColumn>Status</TableColumn>
                <TableColumn>Payment</TableColumn>
                <TableColumn>Total</TableColumn>
                <TableColumn>Date</TableColumn>
                <TableColumn className="text-end">Action</TableColumn>
              </TableHeader>
              <TableBody items={customer.orders}>
                {(order) => (
                  <TableRow key={order.id}>
                    <TableCell className="text-body-medium text-text-primary">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell>
                      <Chip
                        variant="caption"
                        color={getOrderStatusColor(order.status as OrderStatus)}
                      >
                        {order.status}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <Chip
                        variant="caption"
                        color={getPaymentStatusColor(
                          order.paymentStatus as PaymentStatus
                        )}
                      >
                        {order.paymentStatus}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      {formatMoney(order.total, order.currency)}
                    </TableCell>
                    <TableCell className="text-caption-1-regular text-text-secondary">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-end">
                      <ButtonLink
                        href={`/orders/${order.id}`}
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
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div className="flex items-center gap-2">
          <RiTicketLine
            className="size-4 text-foreground-icon-secondary"
            aria-hidden="true"
          />
          <h2 className="text-headline-medium text-text-primary">
            Support Tickets ({customer.tickets.length})
          </h2>
        </div>
        {customer.tickets.length === 0 ? (
          <p className="text-body-regular text-text-secondary">
            No support tickets associated with this customer.
          </p>
        ) : (
          <Table aria-label="Customer support tickets">
            <TableHeader>
              <TableColumn isRowHeader>Ticket #</TableColumn>
              <TableColumn>Subject</TableColumn>
              <TableColumn>Priority</TableColumn>
              <TableColumn>Status</TableColumn>
              <TableColumn>Created</TableColumn>
            </TableHeader>
            <TableBody items={customer.tickets}>
              {(ticket) => (
                <TableRow key={ticket.id}>
                  <TableCell className="text-body-medium text-text-primary">
                    {ticket.ticketNumber}
                  </TableCell>
                  <TableCell>{ticket.subject}</TableCell>
                  <TableCell>
                    <Chip variant="caption" color="neutral">
                      {ticket.priority}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <Chip
                      variant="caption"
                      color={
                        ticket.status === "RESOLVED" || ticket.status === "CLOSED"
                          ? "lime"
                          : "yellow"
                      }
                    >
                      {ticket.status}
                    </Chip>
                  </TableCell>
                  <TableCell className="text-caption-1-regular text-text-secondary">
                    {new Date(ticket.createdAt).toLocaleDateString()}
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
