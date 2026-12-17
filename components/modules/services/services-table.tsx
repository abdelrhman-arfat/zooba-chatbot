"use client";

import { RiBriefcaseLine, RiDeleteBinLine, RiEditLine } from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Pagination } from "@/components/base/pagination/pagination";
import { SearchField } from "@/components/base/search-field/search-field";
import { Select, SelectItem } from "@/components/base/select/select";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Switch } from "@/components/base/switch/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import type {
  ServicePricingType,
  ServiceStatus,
} from "@/lib/db/models/service.model";
import type { SerializedCategory } from "@/lib/services/category.service";
import type { SerializedService } from "@/lib/services/service-catalog.service";

export interface ServicesTableProps {
  services: SerializedService[];
  categories: SerializedCategory[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  categoryFilter: string;
  pricingFilter: "all" | ServicePricingType;
  statusFilter: "all" | ServiceStatus;
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
  onPricingFilterChange: (value: "all" | ServicePricingType) => void;
  onStatusFilterChange: (value: "all" | ServiceStatus) => void;
  onPageChange: (page: number) => void;
  onEdit: (service: SerializedService) => void;
  onToggleStatus: (service: SerializedService) => void;
  onDelete: (service: SerializedService) => void;
}

const PRICING_BADGE_MAP: Record<
  ServicePricingType,
  { label: string; color: ChipColor }
> = {
  FIXED: { label: "Fixed", color: "blue" },
  STARTING_FROM: { label: "Starting From", color: "cyan" },
  CUSTOM_QUOTE: { label: "Custom Quote", color: "purple" },
};

function formatServicePrice(service: SerializedService): string {
  if (service.pricingType === "CUSTOM_QUOTE" || service.basePrice === undefined) {
    return "Custom Quote";
  }
  try {
    const formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: service.currency || "USD",
    }).format(service.basePrice);
    return service.pricingType === "STARTING_FROM"
      ? `From ${formatted}`
      : formatted;
  } catch {
    return `${service.currency} ${service.basePrice.toFixed(2)}`;
  }
}

/**
 * Displays paginated services with search, category/pricing/status filters, status toggle, and actions.
 */
export function ServicesTable({
  services,
  categories,
  total,
  page,
  totalPages,
  isLoading,
  search,
  categoryFilter,
  pricingFilter,
  statusFilter,
  onSearchChange,
  onCategoryFilterChange,
  onPricingFilterChange,
  onStatusFilterChange,
  onPageChange,
  onEdit,
  onToggleStatus,
  onDelete,
}: ServicesTableProps) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          aria-label="Search services"
          placeholder="Search services..."
          value={search}
          onChange={onSearchChange}
          className="w-full sm:max-w-xs"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by category"
            selectedKey={categoryFilter}
            onSelectionChange={(key) =>
              onCategoryFilterChange((key as string) ?? "all")
            }
            size="sm"
            className="w-40"
          >
            <SelectItem id="all">All categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} id={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </Select>

          <Select
            aria-label="Filter by pricing type"
            selectedKey={pricingFilter}
            onSelectionChange={(key) =>
              onPricingFilterChange((key as "all" | ServicePricingType) ?? "all")
            }
            size="sm"
            className="w-40"
          >
            <SelectItem id="all">All pricing</SelectItem>
            <SelectItem id="FIXED">Fixed</SelectItem>
            <SelectItem id="STARTING_FROM">Starting From</SelectItem>
            <SelectItem id="CUSTOM_QUOTE">Custom Quote</SelectItem>
          </Select>

          <Select
            aria-label="Filter by status"
            selectedKey={statusFilter}
            onSelectionChange={(key) =>
              onStatusFilterChange((key as "all" | ServiceStatus) ?? "all")
            }
            size="sm"
            className="w-36"
          >
            <SelectItem id="all">All statuses</SelectItem>
            <SelectItem id="ACTIVE">Active</SelectItem>
            <SelectItem id="INACTIVE">Inactive</SelectItem>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-separator-border bg-background-secondary-default px-6 py-12 text-center">
          <p className="text-body-medium text-text-primary">No services found</p>
          <p className="max-w-md text-body-regular text-text-secondary">
            Add offered services (fixed price, starting-from, or custom quote)
            with deliverables and requirements.
          </p>
        </div>
      ) : (
        <Table aria-label="Services catalog">
          <TableHeader>
            <TableColumn isRowHeader>Service</TableColumn>
            <TableColumn>Category</TableColumn>
            <TableColumn>Pricing</TableColumn>
            <TableColumn>Price</TableColumn>
            <TableColumn>Duration</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn className="text-end">Actions</TableColumn>
          </TableHeader>
          <TableBody items={services}>
            {(service) => {
              const pricingMeta = PRICING_BADGE_MAP[service.pricingType];
              return (
                <TableRow key={service.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-secondary">
                        <RiBriefcaseLine className="size-4" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-body-medium text-text-primary">
                          {service.name}
                        </span>
                        <span className="truncate text-caption-1-regular text-text-tertiary">
                          {service.deliverables.length} deliverable
                          {service.deliverables.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-body-regular text-text-secondary">
                      {service.categoryName ?? "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Chip color={pricingMeta.color}>{pricingMeta.label}</Chip>
                  </TableCell>
                  <TableCell>
                    <span className="text-body-medium text-text-primary">
                      {formatServicePrice(service)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-body-regular text-text-secondary">
                      {service.durationEstimate ?? "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        size="sm"
                        aria-label={`Toggle ${service.name} active status`}
                        isSelected={service.status === "ACTIVE"}
                        onChange={() => onToggleStatus(service)}
                      />
                      <Chip
                        color={service.status === "ACTIVE" ? "lime" : "neutral"}
                      >
                        {service.status}
                      </Chip>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiEditLine}
                        aria-label={`Edit ${service.name}`}
                        onClick={() => onEdit(service)}
                      />
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiDeleteBinLine}
                        aria-label={`Delete ${service.name}`}
                        onClick={() => onDelete(service)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            }}
          </TableBody>
        </Table>
      )}

      {total > 0 ? (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-separator-border pt-4 sm:flex-row">
          <p className="text-caption-1-regular text-text-secondary">
            Showing {services.length} of {total} service{total === 1 ? "" : "s"}
          </p>
          {totalPages > 1 ? (
            <Pagination
              page={page}
              totalPages={totalPages}
              onChange={onPageChange}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
