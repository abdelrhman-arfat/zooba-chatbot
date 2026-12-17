"use client";

import { RiCustomerService2Line, RiEyeLine } from "@remixicon/react";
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
import type { TicketPriority, TicketStatus } from "@/lib/db/models/support-ticket.model";
import type { SerializedSupportTicketSummary } from "@/lib/services/support.service";

export interface TicketsTableProps {
  tickets: SerializedSupportTicketSummary[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  statusFilter: "all" | TicketStatus;
  priorityFilter: "all" | TicketPriority;
  fromDate: string;
  toDate: string;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: "all" | TicketStatus) => void;
  onPriorityFilterChange: (value: "all" | TicketPriority) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onPageChange: (page: number) => void;
}

export function getTicketStatusColor(status: TicketStatus): ChipColor {
  switch (status) {
    case "RESOLVED":
      return "lime";
    case "IN_PROGRESS":
      return "blue";
    case "WAITING_FOR_CUSTOMER":
      return "purple";
    case "CANCELLED":
      return "rose";
    case "CLOSED":
      return "neutral";
    default:
      return "yellow";
  }
}

export function getTicketPriorityColor(priority: TicketPriority): ChipColor {
  switch (priority) {
    case "URGENT":
      return "rose";
    case "HIGH":
      return "orange";
    case "NORMAL":
      return "cyan";
    default:
      return "neutral";
  }
}

export function formatTicketStatusLabel(status: TicketStatus): string {
  return status.replace(/_/g, " ");
}

/**
 * Displays paginated workspace support tickets with search, status/priority/date filters, and details link.
 */
export function TicketsTable({
  tickets,
  total,
  page,
  totalPages,
  isLoading,
  search,
  statusFilter,
  priorityFilter,
  fromDate,
  toDate,
  onSearchChange,
  onStatusFilterChange,
  onPriorityFilterChange,
  onFromDateChange,
  onToDateChange,
  onPageChange,
}: TicketsTableProps) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <SearchField
            aria-label="Search support tickets"
            placeholder="Search ticket # or subject..."
            value={search}
            onChange={onSearchChange}
            className="w-full sm:w-64"
          />

          <Select
            aria-label="Filter by status"
            selectedKey={statusFilter}
            onSelectionChange={(key) => {
              if (key !== null) {
                onStatusFilterChange(String(key) as "all" | TicketStatus);
              }
            }}
            className="w-48"
          >
            <SelectItem id="all">All statuses</SelectItem>
            <SelectItem id="OPEN">Open</SelectItem>
            <SelectItem id="IN_PROGRESS">In progress</SelectItem>
            <SelectItem id="WAITING_FOR_CUSTOMER">Waiting for customer</SelectItem>
            <SelectItem id="RESOLVED">Resolved</SelectItem>
            <SelectItem id="CLOSED">Closed</SelectItem>
            <SelectItem id="CANCELLED">Cancelled</SelectItem>
          </Select>

          <Select
            aria-label="Filter by priority"
            selectedKey={priorityFilter}
            onSelectionChange={(key) => {
              if (key !== null) {
                onPriorityFilterChange(String(key) as "all" | TicketPriority);
              }
            }}
            className="w-40"
          >
            <SelectItem id="all">All priorities</SelectItem>
            <SelectItem id="LOW">Low</SelectItem>
            <SelectItem id="NORMAL">Normal</SelectItem>
            <SelectItem id="HIGH">High</SelectItem>
            <SelectItem id="URGENT">Urgent</SelectItem>
          </Select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              className="h-9 rounded-lg border border-border-button-default bg-background-primary-default px-3 text-body-2-regular text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            />
            <span className="text-caption-1-regular text-text-tertiary">to</span>
            <input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              className="h-9 rounded-lg border border-border-button-default bg-background-primary-default px-3 text-body-2-regular text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            />
          </div>
        </div>

        <p className="text-caption-1-regular text-text-tertiary">
          {total} {total === 1 ? "ticket" : "tickets"}
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-separator-border bg-background-secondary-default/40 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-background-tertiary-default text-foreground-icon-secondary">
            <RiCustomerService2Line className="size-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-body-medium text-text-primary">No support tickets found</p>
            <p className="text-body-2-regular text-text-secondary">
              Escalated customer requests and manually created tickets will appear here.
            </p>
          </div>
        </div>
      ) : (
        <Table aria-label="Workspace support tickets">
          <TableHeader>
            <TableColumn isRowHeader>Ticket #</TableColumn>
            <TableColumn>Subject</TableColumn>
            <TableColumn>Priority</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Messages</TableColumn>
            <TableColumn>Updated</TableColumn>
            <TableColumn className="text-end">Actions</TableColumn>
          </TableHeader>
          <TableBody items={tickets}>
            {(ticket) => (
              <TableRow key={ticket.id}>
                <TableCell className="text-body-medium text-text-primary">
                  {ticket.ticketNumber}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-body-medium text-text-primary line-clamp-1">
                      {ticket.subject}
                    </span>
                    <span className="text-caption-1-regular text-text-tertiary">
                      Source: {ticket.source}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Chip variant="caption" color={getTicketPriorityColor(ticket.priority)}>
                    {ticket.priority}
                  </Chip>
                </TableCell>
                <TableCell>
                  <Chip variant="caption" color={getTicketStatusColor(ticket.status)}>
                    {formatTicketStatusLabel(ticket.status)}
                  </Chip>
                </TableCell>
                <TableCell className="text-body-2-regular text-text-secondary">
                  {ticket.messageCount}
                </TableCell>
                <TableCell className="text-caption-1-regular text-text-secondary">
                  {new Date(ticket.updatedAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-end">
                  <ButtonLink
                    href={`/support/${ticket.id}`}
                    variant="secondary"
                    size="small"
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

      {totalPages > 1 ? (
        <div className="flex justify-end pt-2">
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={onPageChange}
          />
        </div>
      ) : null}
    </div>
  );
}
