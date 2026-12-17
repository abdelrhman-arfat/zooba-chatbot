"use client";

import { useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RiAddLine, RiBookOpenLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { AlertDialog } from "@/components/base/modal/modal";
import { KbSourceDetailsDrawer } from "@/components/modules/knowledge-base/kb-source-details-drawer";
import { KbSourcesTable } from "@/components/modules/knowledge-base/kb-sources-table";
import { KbUploadDialog } from "@/components/modules/knowledge-base/kb-upload-dialog";
import type { SourceStatus, SourceType } from "@/lib/db/models/source.model";
import type { SerializedSource } from "@/lib/services/source.service";

interface SourcesListResponse {
  items: SerializedSource[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const ACTIVE_INGESTION_STATUSES = new Set<SourceStatus>([
  "PENDING",
  "QUEUED",
  "PROCESSING",
]);

/**
 * Main Knowledge Base client workspace managing source listing, upload/URL ingestion,
 * details inspection, reprocessing, and deletion.
 */
export function KnowledgeBaseWorkspace() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | SourceType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | SourceStatus>("all");
  const [page, setPage] = useState(1);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<SerializedSource | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SerializedSource | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["sources", { search, typeFilter, statusFilter, page }],
    queryFn: async () => {
      const response = await axios.get<SourcesListResponse>("/api/sources", {
        params: {
          search: search.trim() || undefined,
          type: typeFilter === "all" ? undefined : typeFilter,
          status: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: 20,
        },
      });
      return response.data;
    },
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      return items.some((item) => ACTIVE_INGESTION_STATUSES.has(item.status))
        ? 1000
        : false;
    },
  });

  const reprocessMutation = useMutation({
    mutationFn: async (sourceId: string) => {
      const response = await axios.post<{ source: SerializedSource }>(
        `/api/sources/${sourceId}/reprocess`
      );
      return response.data.source;
    },
    onSuccess: (updated) => {
      toast.success(`"${updated.name}" queued for reprocessing`);
      void queryClient.invalidateQueries({ queryKey: ["sources"] });
      void queryClient.invalidateQueries({ queryKey: ["source-detail", updated.id] });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to reprocess source";
      toast.error(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (sourceId: string) => {
      await axios.delete(`/api/sources/${sourceId}`);
      return sourceId;
    },
    onSuccess: (deletedId) => {
      toast.success("Source deleted and vector cleanup queued");
      if (selectedSource?.id === deletedId) {
        setSelectedSource(null);
      }
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["sources"] });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string } | undefined)?.error ??
          error.message
        : "Failed to delete source";
      toast.error(message);
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiBookOpenLine className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-title-1-medium text-text-primary">
              Knowledge Base
            </h1>
            <p className="text-body-regular text-text-secondary">
              Upload documents or ingest public web pages to power grounded AI
              answers.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          leadingIcon={RiAddLine}
          onClick={() => setIsUploadOpen(true)}
        >
          Add Source
        </Button>
      </header>

      <KbSourcesTable
        sources={data?.items ?? []}
        total={data?.total ?? 0}
        page={data?.page ?? page}
        totalPages={data?.totalPages ?? 1}
        isLoading={isLoading}
        search={search}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        reprocessingId={
          reprocessMutation.isPending ? (reprocessMutation.variables ?? null) : null
        }
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        onTypeFilterChange={(value) => {
          setTypeFilter(value);
          setPage(1);
        }}
        onStatusFilterChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        onPageChange={setPage}
        onSelectSource={setSelectedSource}
        onReprocessSource={(source) => reprocessMutation.mutate(source.id)}
        onDeleteSource={setDeleteTarget}
      />

      <KbUploadDialog
        isOpen={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        onSourceCreated={() => {
          void queryClient.invalidateQueries({ queryKey: ["sources"] });
        }}
      />

      <KbSourceDetailsDrawer
        source={selectedSource}
        onClose={() => setSelectedSource(null)}
        onReprocess={(source) => reprocessMutation.mutate(source.id)}
        onDelete={(source) => setDeleteTarget(source)}
        isReprocessing={reprocessMutation.isPending}
      />

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        variant="danger"
        title="Delete Knowledge Source"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? All indexed vectors in Qdrant will be permanently removed.`
            : ""
        }
        confirmLabel="Delete Source"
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
