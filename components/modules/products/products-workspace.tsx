"use client";

import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiAddLine,
  RiBriefcaseLine,
  RiFolderLine,
  RiShoppingBag3Line,
  RiUploadCloud2Line,
} from "@remixicon/react";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { CategoryManagerDialog } from "@/components/modules/products/category-manager-dialog";
import { ProductFormDialog } from "@/components/modules/products/product-form-dialog";
import { ProductImportDialog } from "@/components/modules/products/product-import-dialog";
import { ProductsTable } from "@/components/modules/products/products-table";
import type { ProductStatus } from "@/lib/db/models/product.model";
import type { SerializedCategory } from "@/lib/services/category.service";
import type { SerializedProduct } from "@/lib/services/product.service";

interface ProductsListResponse {
  items: SerializedProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Client workspace for managing products, variants, categories, and vector sync.
 */
export function ProductsWorkspace() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ProductStatus>("all");
  const [page, setPage] = useState(1);

  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<SerializedProduct | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<SerializedProduct | null>(
    null
  );

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await axios.get<{ items: SerializedCategory[] }>(
        "/api/categories"
      );
      return response.data.items;
    },
  });

  const { data: productsData, isLoading } = useQuery({
    queryKey: [
      "products",
      { search, categoryFilter, statusFilter, page },
    ],
    queryFn: async () => {
      const response = await axios.get<ProductsListResponse>("/api/products", {
        params: {
          search: search.trim() || undefined,
          categoryId: categoryFilter === "all" ? undefined : categoryFilter,
          status: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: 20,
        },
      });
      return response.data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (product: SerializedProduct) => {
      const nextStatus: ProductStatus =
        product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await axios.patch(`/api/products/${product.id}`, { status: nextStatus });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: () => {
      toast.error("Failed to update product status");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (productId: string) => {
      await axios.delete(`/api/products/${productId}`);
    },
    onSuccess: () => {
      toast.success("Product deleted and vector removed");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: () => {
      toast.error("Failed to delete product");
    },
  });

  const categories = categoriesData ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiShoppingBag3Line className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-title-1-medium text-text-primary">Products</h1>
            <p className="text-body-regular text-text-secondary">
              Manage catalog items, pricing, variants, and categories synced to
              Qdrant.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink
            href="/services"
            variant="secondary"
            leadingIcon={RiBriefcaseLine}
          >
            Services Catalog
          </ButtonLink>
          <Button
            type="button"
            variant="secondary"
            leadingIcon={RiFolderLine}
            onClick={() => setIsCategoriesOpen(true)}
          >
            Categories
          </Button>
          <Button
            type="button"
            variant="secondary"
            leadingIcon={RiUploadCloud2Line}
            onClick={() => setIsImportOpen(true)}
          >
            Import PDF / CSV
          </Button>
          <Button
            type="button"
            variant="primary"
            leadingIcon={RiAddLine}
            onClick={() => {
              setEditingProduct(null);
              setIsFormOpen(true);
            }}
          >
            Add Product
          </Button>
        </div>
      </header>

      <ProductsTable
        products={productsData?.items ?? []}
        categories={categories}
        total={productsData?.total ?? 0}
        page={productsData?.page ?? page}
        totalPages={productsData?.totalPages ?? 1}
        isLoading={isLoading}
        search={search}
        categoryFilter={categoryFilter}
        statusFilter={statusFilter}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onCategoryFilterChange={(val) => {
          setCategoryFilter(val);
          setPage(1);
        }}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onPageChange={setPage}
        onEdit={(product) => {
          setEditingProduct(product);
          setIsFormOpen(true);
        }}
        onToggleStatus={(product) => toggleMutation.mutate(product)}
        onDelete={setDeleteTarget}
      />

      <CategoryManagerDialog
        isOpen={isCategoriesOpen}
        onOpenChange={setIsCategoriesOpen}
        categories={categories}
      />

      <ProductFormDialog
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        product={editingProduct}
        categories={categories}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ["products"] });
        }}
      />

      <ProductImportDialog
        isOpen={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImported={() => {
          void queryClient.invalidateQueries({ queryKey: ["products"] });
          void queryClient.invalidateQueries({ queryKey: ["categories"] });
        }}
      />

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        variant="danger"
        title="Delete Product"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its vector embedding will also be removed from Qdrant.`
            : ""
        }
        confirmLabel="Delete Product"
        pendingLabel="Deleting..."
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteMutation.mutateAsync(deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
