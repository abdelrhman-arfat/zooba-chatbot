"use client";

import { RiDeleteBinLine, RiEditLine, RiShoppingBag3Line } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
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
import type { ProductStatus } from "@/lib/db/models/product.model";
import type { SerializedCategory } from "@/lib/services/category.service";
import type { SerializedProduct } from "@/lib/services/product.service";

export interface ProductsTableProps {
  products: SerializedProduct[];
  categories: SerializedCategory[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  categoryFilter: string;
  statusFilter: "all" | ProductStatus;
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
  onStatusFilterChange: (value: "all" | ProductStatus) => void;
  onPageChange: (page: number) => void;
  onEdit: (product: SerializedProduct) => void;
  onToggleStatus: (product: SerializedProduct) => void;
  onDelete: (product: SerializedProduct) => void;
}

function formatPrice(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(price);
  } catch {
    return `${currency} ${price.toFixed(2)}`;
  }
}

/**
 * Displays paginated catalog products with search, category/status filters, status toggle, and actions.
 */
export function ProductsTable({
  products,
  categories,
  total,
  page,
  totalPages,
  isLoading,
  search,
  categoryFilter,
  statusFilter,
  onSearchChange,
  onCategoryFilterChange,
  onStatusFilterChange,
  onPageChange,
  onEdit,
  onToggleStatus,
  onDelete,
}: ProductsTableProps) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          aria-label="Search products"
          placeholder="Search by name or SKU..."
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
            className="w-44"
          >
            <SelectItem id="all">All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} id={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            selectedKey={statusFilter}
            onSelectionChange={(key) =>
              onStatusFilterChange((key as "all" | ProductStatus) ?? "all")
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
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-separator-border bg-background-secondary-default px-6 py-12 text-center">
          <p className="text-body-medium text-text-primary">No products found</p>
          <p className="max-w-md text-body-regular text-text-secondary">
            Add products with pricing and variants so your AI assistant can
            recommend live catalog items to customers.
          </p>
        </div>
      ) : (
        <Table aria-label="Products catalog">
          <TableHeader>
            <TableColumn isRowHeader>Product</TableColumn>
            <TableColumn>Category</TableColumn>
            <TableColumn>Price</TableColumn>
            <TableColumn>Variants</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn className="text-end">Actions</TableColumn>
          </TableHeader>
          <TableBody items={products}>
            {(product) => (
              <TableRow key={product.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-secondary">
                      <RiShoppingBag3Line className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-body-medium text-text-primary">
                        {product.name}
                      </span>
                      <span className="truncate text-caption-1-regular text-text-tertiary">
                        {product.sku ? `SKU: ${product.sku}` : product.slug}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-body-regular text-text-secondary">
                    {product.categoryName ?? "—"}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-body-medium text-text-primary">
                    {formatPrice(product.price, product.currency)}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-body-regular text-text-secondary">
                    {product.variants.length}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch
                      size="sm"
                      aria-label={`Toggle ${product.name} active status`}
                      isSelected={product.status === "ACTIVE"}
                      onChange={() => onToggleStatus(product)}
                    />
                    <Chip
                      color={product.status === "ACTIVE" ? "lime" : "neutral"}
                    >
                      {product.status}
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
                      aria-label={`Edit ${product.name}`}
                      onClick={() => onEdit(product)}
                    />
                    <Button
                      type="button"
                      size="small"
                      variant="ghost"
                      iconOnly
                      leadingIcon={RiDeleteBinLine}
                      aria-label={`Delete ${product.name}`}
                      onClick={() => onDelete(product)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}

      {total > 0 ? (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-separator-border pt-4 sm:flex-row">
          <p className="text-caption-1-regular text-text-secondary">
            Showing {products.length} of {total} product{total === 1 ? "" : "s"}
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
