"use client";

import {
  RiCheckDoubleLine,
  RiMessage3Line,
  RiShoppingBag3Line,
  RiUserLine,
} from "@remixicon/react";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { Select, SelectItem } from "@/components/base/select/select";
import type { TicketPriority, TicketStatus } from "@/lib/db/models/support-ticket.model";
import type { SerializedSupportTicketDetails } from "@/lib/services/support.service";

export interface TicketSidebarActionsProps {
  ticket: SerializedSupportTicketDetails;
  isUpdating: boolean;
  isClosing: boolean;
  onStatusChange: (status: TicketStatus) => void;
  onPriorityChange: (priority: TicketPriority) => void;
  onCloseTicket: () => void;
}

/**
 * Sidebar controls for ticket status, manual priority, closing, and linked entities.
 */
export function TicketSidebarActions({
  ticket,
  isUpdating,
  isClosing,
  onStatusChange,
  onPriorityChange,
  onCloseTicket,
}: TicketSidebarActionsProps) {
  return (
    <aside className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h2 className="text-headline-medium text-text-primary">Ticket Controls</h2>

        <Select
          label="Status"
          selectedKey={ticket.status}
          isDisabled={isUpdating}
          onSelectionChange={(key) => {
            if (key !== null) {
              onStatusChange(String(key) as TicketStatus);
            }
          }}
        >
          <SelectItem id="OPEN">Open</SelectItem>
          <SelectItem id="IN_PROGRESS">In progress</SelectItem>
          <SelectItem id="WAITING_FOR_CUSTOMER">Waiting for customer</SelectItem>
          <SelectItem id="RESOLVED">Resolved</SelectItem>
          <SelectItem id="CLOSED">Closed</SelectItem>
          <SelectItem id="CANCELLED">Cancelled</SelectItem>
        </Select>

        <Select
          label="Priority"
          selectedKey={ticket.priority}
          isDisabled={isUpdating}
          onSelectionChange={(key) => {
            if (key !== null) {
              onPriorityChange(String(key) as TicketPriority);
            }
          }}
        >
          <SelectItem id="LOW">Low</SelectItem>
          <SelectItem id="NORMAL">Normal</SelectItem>
          <SelectItem id="HIGH">High</SelectItem>
          <SelectItem id="URGENT">Urgent</SelectItem>
        </Select>

        {ticket.status !== "CLOSED" ? (
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiCheckDoubleLine}
            isDisabled={isClosing}
            onPress={onCloseTicket}
          >
            Close Ticket
          </Button>
        ) : null}

        <dl className="flex flex-col gap-2 border-t border-separator-border pt-4 text-caption-1-regular">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-text-tertiary">Source</dt>
            <dd className="text-text-primary">{ticket.source}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-text-tertiary">Created</dt>
            <dd className="text-text-primary">
              {new Date(ticket.createdAt).toLocaleString()}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-text-tertiary">Updated</dt>
            <dd className="text-text-primary">
              {new Date(ticket.updatedAt).toLocaleString()}
            </dd>
          </div>
          {ticket.closedAt ? (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-tertiary">Closed</dt>
              <dd className="text-text-primary">
                {new Date(ticket.closedAt).toLocaleString()}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h2 className="text-headline-medium text-text-primary">Linked Records</h2>

        {ticket.customer ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default/50 p-3">
            <div className="flex items-center gap-2 text-body-2-semibold text-text-primary">
              <RiUserLine className="size-4 text-foreground-icon-secondary" aria-hidden="true" />
              <span>{ticket.customer.name}</span>
            </div>
            {ticket.customer.phone ? (
              <p className="text-caption-1-regular text-text-secondary">
                {ticket.customer.phone}
              </p>
            ) : null}
            {ticket.customer.email ? (
              <p className="text-caption-1-regular text-text-secondary">
                {ticket.customer.email}
              </p>
            ) : null}
            <ButtonLink
              href={`/customers/${ticket.customer.id}`}
              variant="secondary"
              size="small"
            >
              View Customer
            </ButtonLink>
          </div>
        ) : (
          <p className="text-body-2-regular text-text-tertiary">
            No customer record linked.
          </p>
        )}

        {ticket.order ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default/50 p-3">
            <div className="flex items-center gap-2 text-body-2-semibold text-text-primary">
              <RiShoppingBag3Line
                className="size-4 text-foreground-icon-secondary"
                aria-hidden="true"
              />
              <span>Order {ticket.order.orderNumber}</span>
            </div>
            <p className="text-caption-1-regular text-text-secondary">
              Status: {ticket.order.status} · {ticket.order.currency}{" "}
              {ticket.order.total.toFixed(2)}
            </p>
            <ButtonLink
              href={`/orders/${ticket.order.id}`}
              variant="secondary"
              size="small"
            >
              View Order
            </ButtonLink>
          </div>
        ) : null}

        {ticket.chatSessionId ? (
          <ButtonLink
            href={`/chat?sessionId=${ticket.chatSessionId}`}
            variant="secondary"
            size="small"
            leadingIcon={RiMessage3Line}
          >
            Open Chat Session
          </ButtonLink>
        ) : null}
      </section>
    </aside>
  );
}
