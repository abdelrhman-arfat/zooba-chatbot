"use client";

import { RiEyeLine, RiUserLine } from "@remixicon/react";
import { ButtonLink } from "@/components/base/buttons/button";
import { Pagination } from "@/components/base/pagination/pagination";
import { SearchField } from "@/components/base/search-field/search-field";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import type { SerializedCustomer } from "@/lib/services/customer.service";

export interface CustomersTableProps {
  customers: SerializedCustomer[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
}

/**
 * Displays paginated CRM customers with search, order counts, and profile link.
 */
export function CustomersTable({
  customers,
  total,
  page,
  totalPages,
  isLoading,
  search,
  onSearchChange,
  onPageChange,
}: CustomersTableProps) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          aria-label="Search customers"
          placeholder="Search by name, phone, or email..."
          value={search}
          onChange={onSearchChange}
          className="w-full sm:max-w-xs"
        />
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-separator-border bg-background-secondary-default px-6 py-12 text-center">
          <p className="text-body-medium text-text-primary">No customers found</p>
          <p className="max-w-md text-body-regular text-text-secondary">
            Customers who place orders or submit inquiries through the AI agent
            are automatically stored here.
          </p>
        </div>
      ) : (
        <Table aria-label="Customers list">
          <TableHeader>
            <TableColumn isRowHeader>Customer</TableColumn>
            <TableColumn>Phone</TableColumn>
            <TableColumn>Addresses</TableColumn>
            <TableColumn>Orders</TableColumn>
            <TableColumn>Last Order</TableColumn>
            <TableColumn className="text-end">Actions</TableColumn>
          </TableHeader>
          <TableBody items={customers}>
            {(customer) => (
              <TableRow key={customer.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-secondary">
                      <RiUserLine className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-body-medium text-text-primary">
                        {customer.name}
                      </span>
                      <span className="text-caption-1-regular text-text-tertiary">
                        {customer.email ?? "No email"}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-body-regular text-text-primary">
                    {customer.phone}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-body-regular text-text-secondary">
                    {customer.addresses.length}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-body-medium text-text-primary">
                    {customer.orderCount}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-caption-1-regular text-text-secondary">
                    {customer.lastOrderDate
                      ? new Date(customer.lastOrderDate).toLocaleDateString()
                      : "—"}
                  </span>
                </TableCell>
                <TableCell className="text-end">
                  <ButtonLink
                    href={`/customers/${customer.id}`}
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
            Showing {customers.length} of {total} customers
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
