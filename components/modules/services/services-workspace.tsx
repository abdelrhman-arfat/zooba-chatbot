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
import { ServiceFormDialog } from "@/components/modules/services/service-form-dialog";
import { ServiceImportDialog } from "@/components/modules/services/service-import-dialog";
import { ServicesTable } from "@/components/modules/services/services-table";
import type {
  ServicePricingType,
  ServiceStatus,
} from "@/lib/db/models/service.model";
import type { SerializedCategory } from "@/lib/services/category.service";
import type { SerializedService } from "@/lib/services/service-catalog.service";

interface ServicesListResponse {
  items: SerializedService[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Client workspace for managing offered services, pricing types, deliverables, and vector sync.
 */
export function ServicesWorkspace() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [pricingFilter, setPricingFilter] = useState<"all" | ServicePricingType>(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | ServiceStatus>("all");
  const [page, setPage] = useState(1);

  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editingService, setEditingService] = useState<SerializedService | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<SerializedService | null>(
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

  const { data: servicesData, isLoading } = useQuery({
    queryKey: [
      "services",
      { search, categoryFilter, pricingFilter, statusFilter, page },
    ],
    queryFn: async () => {
      const response = await axios.get<ServicesListResponse>("/api/services", {
        params: {
          search: search.trim() || undefined,
          categoryId: categoryFilter === "all" ? undefined : categoryFilter,
          pricingType: pricingFilter === "all" ? undefined : pricingFilter,
          status: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: 20,
        },
      });
      return response.data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (service: SerializedService) => {
      const nextStatus: ServiceStatus =
        service.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await axios.patch(`/api/services/${service.id}`, { status: nextStatus });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["services"] });
    },
    onError: () => {
      toast.error("Failed to update service status");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (serviceId: string) => {
      await axios.delete(`/api/services/${serviceId}`);
    },
    onSuccess: () => {
      toast.success("Service deleted and vector removed");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["services"] });
    },
    onError: () => {
      toast.error("Failed to delete service");
    },
  });

  const categories = categoriesData ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiBriefcaseLine className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-title-1-medium text-text-primary">Services</h1>
            <p className="text-body-regular text-text-secondary">
              Configure offered services, pricing models, deliverables, and
              customer requirements.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink
            href="/products"
            variant="secondary"
            leadingIcon={RiShoppingBag3Line}
          >
            Products Catalog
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
              setEditingService(null);
              setIsFormOpen(true);
            }}
          >
            Add Service
          </Button>
        </div>
      </header>

      <ServicesTable
        services={servicesData?.items ?? []}
        categories={categories}
        total={servicesData?.total ?? 0}
        page={servicesData?.page ?? page}
        totalPages={servicesData?.totalPages ?? 1}
        isLoading={isLoading}
        search={search}
        categoryFilter={categoryFilter}
        pricingFilter={pricingFilter}
        statusFilter={statusFilter}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onCategoryFilterChange={(val) => {
          setCategoryFilter(val);
          setPage(1);
        }}
        onPricingFilterChange={(val) => {
          setPricingFilter(val);
          setPage(1);
        }}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onPageChange={setPage}
        onEdit={(service) => {
          setEditingService(service);
          setIsFormOpen(true);
        }}
        onToggleStatus={(service) => toggleMutation.mutate(service)}
        onDelete={setDeleteTarget}
      />

      <CategoryManagerDialog
        isOpen={isCategoriesOpen}
        onOpenChange={setIsCategoriesOpen}
        categories={categories}
      />

      <ServiceFormDialog
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        service={editingService}
        categories={categories}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ["services"] });
        }}
      />

      <ServiceImportDialog
        isOpen={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImported={() => {
          void queryClient.invalidateQueries({ queryKey: ["services"] });
          void queryClient.invalidateQueries({ queryKey: ["categories"] });
        }}
      />

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        variant="danger"
        title="Delete Service"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its vector embedding will also be removed from Qdrant.`
            : ""
        }
        confirmLabel="Delete Service"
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
