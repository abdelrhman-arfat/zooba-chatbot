"use client";

import Link from "next/link";
import {
  RiArrowRightLine,
  RiBookOpenLine,
  RiChat3Line,
  RiCustomerService2Line,
  RiFileList3Line,
  RiShoppingBag3Line,
  RiUserLine,
} from "@remixicon/react";
import { StatCards, type Stat } from "@/components/application/dashboard/stat-cards";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import type { DashboardSummary } from "@/lib/services/dashboard.service";
import type { OrderStatus } from "@/lib/db/models/order.model";
import type { TicketPriority, TicketStatus } from "@/lib/db/models/support-ticket.model";

export interface DashboardOverviewProps {
  workspaceName: string;
  summary: DashboardSummary;
}

const ORDER_STATUS_COLORS: Record<OrderStatus, ChipColor> = {
  PENDING: "yellow",
  CONFIRMED: "blue",
  PROCESSING: "cyan",
  SHIPPED: "purple",
  DELIVERED: "lime",
  CANCELLED: "rose",
};

const TICKET_STATUS_COLORS: Record<TicketStatus, ChipColor> = {
  OPEN: "yellow",
  IN_PROGRESS: "blue",
  WAITING_FOR_CUSTOMER: "purple",
  RESOLVED: "lime",
  CLOSED: "neutral",
  CANCELLED: "rose",
};

const TICKET_PRIORITY_COLORS: Record<TicketPriority, ChipColor> = {
  LOW: "neutral",
  NORMAL: "cyan",
  HIGH: "orange",
  URGENT: "rose",
};

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * Operator Overview Dashboard displaying live KPI stat cards and recent activity.
 */
export function DashboardOverview({ workspaceName, summary }: DashboardOverviewProps) {
  const stats: Stat[] = [
    {
      icon: RiBookOpenLine,
      label: "Knowledge Sources",
      value: summary.readySourcesCount.toLocaleString(),
      delta:
        summary.failedSourcesCount > 0
          ? `${summary.failedSourcesCount} failed`
          : "Ready",
      deltaColor: summary.failedSourcesCount > 0 ? "rose" : "lime",
    },
    {
      icon: RiShoppingBag3Line,
      label: "Active Products",
      value: summary.activeProductsCount.toLocaleString(),
      delta: "Catalog",
      deltaColor: "neutral",
    },
    {
      icon: RiFileList3Line,
      label: "Total Orders",
      value: summary.totalOrdersCount.toLocaleString(),
      delta: "All time",
      deltaColor: "neutral",
    },
    {
      icon: RiUserLine,
      label: "Customers",
      value: summary.totalCustomersCount.toLocaleString(),
      delta: "Profiles",
      deltaColor: "neutral",
    },
    {
      icon: RiCustomerService2Line,
      label: "Open Tickets",
      value: summary.openTicketsCount.toLocaleString(),
      delta: summary.openTicketsCount > 0 ? "Needs review" : "All clear",
      deltaColor: summary.openTicketsCount > 0 ? "rose" : "lime",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Workspace banner */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <h2 className="text-title-3-semibold text-text-primary">
            Welcome to {workspaceName}
          </h2>
          <p className="text-body-regular text-text-secondary">
            Manage your knowledge base, product catalog, AI agent conversations, orders, and support tickets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <ButtonLink
            href="/knowledge-base"
            variant="secondary"
            size="medium"
            leadingIcon={RiBookOpenLine}
          >
            Add Knowledge
          </ButtonLink>
          <ButtonLink
            href="/chat"
            variant="primary"
            size="medium"
            leadingIcon={RiChat3Line}
          >
            Open Chat
          </ButtonLink>
        </div>
      </section>

      {/* KPI Stat Cards */}
      <StatCards variant="plain" columns={4} stats={stats} />

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent Orders */}
        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RiFileList3Line className="size-5 text-foreground-icon-secondary" aria-hidden />
              <h3 className="text-headline-medium text-text-primary">Recent Orders</h3>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1 text-body-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              View all
              <RiArrowRightLine className="size-4 rtl:rotate-180" aria-hidden />
            </Link>
          </div>

          {summary.recentOrders.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-2xl bg-background-secondary-default p-4">
              <p className="text-body-medium text-text-primary">No orders yet</p>
              <p className="text-body-regular text-text-secondary">
                Orders placed through the AI agent or storefront will appear here.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-separator-border">
              {summary.recentOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link
                      href={`/orders/${order.id}`}
                      className="truncate text-body-medium text-text-primary hover:underline"
                    >
                      {order.orderNumber} · {order.customerName}
                    </Link>
                    <span className="text-caption-1-regular text-text-tertiary">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-body-medium tabular-nums text-text-primary">
                      {formatCurrency(order.total, order.currency)}
                    </span>
                    <Chip variant="caption" color={ORDER_STATUS_COLORS[order.status]}>
                      {order.status}
                    </Chip>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Support Tickets */}
        <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RiCustomerService2Line
                className="size-5 text-foreground-icon-secondary"
                aria-hidden
              />
              <h3 className="text-headline-medium text-text-primary">
                Recent Support Tickets
              </h3>
            </div>
            <Link
              href="/support"
              className="inline-flex items-center gap-1 text-body-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              View all
              <RiArrowRightLine className="size-4 rtl:rotate-180" aria-hidden />
            </Link>
          </div>

          {summary.recentTickets.length === 0 ? (
            <div className="flex flex-col items-start gap-2 rounded-2xl bg-background-secondary-default p-4">
              <p className="text-body-medium text-text-primary">No support tickets</p>
              <p className="text-body-regular text-text-secondary">
                Escalated customer conversations and support requests will appear here.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-separator-border">
              {summary.recentTickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link
                      href={`/support/${ticket.id}`}
                      className="truncate text-body-medium text-text-primary hover:underline"
                    >
                      {ticket.ticketNumber} · {ticket.subject}
                    </Link>
                    <span className="text-caption-1-regular text-text-tertiary">
                      {formatDate(ticket.createdAt)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Chip variant="caption" color={TICKET_PRIORITY_COLORS[ticket.priority]}>
                      {ticket.priority}
                    </Chip>
                    <Chip variant="caption" color={TICKET_STATUS_COLORS[ticket.status]}>
                      {ticket.status}
                    </Chip>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
