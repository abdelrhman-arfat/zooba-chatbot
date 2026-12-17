"use client";

import {
  RiDeleteBinLine,
  RiEyeLine,
  RiFileTextLine,
  RiGlobalLine,
  RiRefreshLine,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Pagination } from "@/components/base/pagination/pagination";
import { ProgressBar } from "@/components/base/progress/progress";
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
import type {
  SourceProcessingStage,
  SourceStatus,
  SourceType,
} from "@/lib/db/models/source.model";
import type { SerializedSource } from "@/lib/services/source.service";

export interface KbSourcesTableProps {
  sources: SerializedSource[];
  total: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  search: string;
  typeFilter: "all" | SourceType;
  statusFilter: "all" | SourceStatus;
  reprocessingId: string | null;
  onSearchChange: (value: string) => void;
  onTypeFilterChange: (value: "all" | SourceType) => void;
  onStatusFilterChange: (value: "all" | SourceStatus) => void;
  onPageChange: (page: number) => void;
  onSelectSource: (source: SerializedSource) => void;
  onReprocessSource: (source: SerializedSource) => void;
  onDeleteSource: (source: SerializedSource) => void;
}

const STATUS_COLOR_MAP: Record<SourceStatus, ChipColor> = {
  PENDING: "neutral",
  QUEUED: "yellow",
  PROCESSING: "blue",
  READY: "lime",
  FAILED: "rose",
  DELETED: "neutral",
};

const STAGE_LABEL_MAP: Record<SourceProcessingStage, string> = {
  QUEUED: "Queued...",
  EXTRACTING: "Extracting text...",
  CHUNKING: "Creating chunks...",
  EMBEDDING: "Embedding chunks...",
  COMPLETED: "Completed",
  FAILED: "Failed",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Displays paginated knowledge base sources with search, type/status filters, and row actions.
 */
export function KbSourcesTable({
  sources,
  total,
  page,
  totalPages,
  isLoading,
  search,
  typeFilter,
  statusFilter,
  reprocessingId,
  onSearchChange,
  onTypeFilterChange,
  onStatusFilterChange,
  onPageChange,
  onSelectSource,
  onReprocessSource,
  onDeleteSource,
}: KbSourcesTableProps) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          aria-label="Search sources"
          placeholder="Search by file name or URL..."
          value={search}
          onChange={onSearchChange}
          className="w-full sm:max-w-xs"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by type"
            placeholder="All types"
            selectedKey={typeFilter}
            onSelectionChange={(key) =>
              onTypeFilterChange((key as "all" | SourceType) ?? "all")
            }
            size="sm"
            className="w-36"
          >
            <SelectItem id="all">All types</SelectItem>
            <SelectItem id="file">Files</SelectItem>
            <SelectItem id="url">URLs</SelectItem>
          </Select>

          <Select
            aria-label="Filter by status"
            placeholder="All statuses"
            selectedKey={statusFilter}
            onSelectionChange={(key) =>
              onStatusFilterChange((key as "all" | SourceStatus) ?? "all")
            }
            size="sm"
            className="w-40"
          >
            <SelectItem id="all">All statuses</SelectItem>
            <SelectItem id="QUEUED">Queued</SelectItem>
            <SelectItem id="PROCESSING">Processing</SelectItem>
            <SelectItem id="READY">Ready</SelectItem>
            <SelectItem id="FAILED">Failed</SelectItem>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : sources.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-separator-border bg-background-secondary-default px-6 py-12 text-center">
          <p className="text-body-medium text-text-primary">
            No knowledge sources found
          </p>
          <p className="max-w-md text-body-regular text-text-secondary">
            Upload a PDF, DOCX, TXT, Markdown, or HTML file, or add a public URL
            to index content for your AI assistant.
          </p>
        </div>
      ) : (
        <Table aria-label="Knowledge base sources">
          <TableHeader>
            <TableColumn isRowHeader>Source</TableColumn>
            <TableColumn>Type</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Chunks</TableColumn>
            <TableColumn>Added</TableColumn>
            <TableColumn className="text-end">Actions</TableColumn>
          </TableHeader>
          <TableBody items={sources}>
            {(source) => {
              const TypeIcon =
                source.type === "url" ? RiGlobalLine : RiFileTextLine;
              const isBusy =
                source.status === "QUEUED" ||
                source.status === "PROCESSING" ||
                reprocessingId === source.id;

              return (
                <TableRow
                  key={source.id}
                  onAction={() => onSelectSource(source)}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-secondary">
                        <TypeIcon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-body-medium text-text-primary">
                          {source.name}
                        </span>
                        {source.url ? (
                          <span
                            dir="ltr"
                            className="truncate text-caption-1-regular text-text-tertiary"
                          >
                            {source.url}
                          </span>
                        ) : source.mimeType ? (
                          <span className="truncate text-caption-1-regular text-text-tertiary">
                            {source.mimeType}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-body-regular uppercase text-text-secondary">
                      {source.type}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Chip color={STATUS_COLOR_MAP[source.status]}>
                      {source.status}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    {source.status === "PENDING" ||
                    source.status === "QUEUED" ||
                    source.status === "PROCESSING" ? (
                      <div className="flex min-w-36 flex-col gap-1">
                        {source.totalChunks > 0 ? (
                          <>
                            <ProgressBar
                              aria-label={`Embedding progress for ${source.name}`}
                              size="sm"
                              value={Math.round(
                                (source.processedChunks / source.totalChunks) * 100
                              )}
                              showValueLabel={false}
                            />
                            <span className="text-caption-1-regular text-text-secondary tabular-nums">
                              {source.processedChunks.toLocaleString()} /{" "}
                              {source.totalChunks.toLocaleString()} chunks
                            </span>
                          </>
                        ) : (
                          <>
                            <ProgressBar
                              aria-label={`Processing ${source.name}`}
                              size="sm"
                              isIndeterminate
                            />
                            <span className="text-caption-1-regular text-text-secondary">
                              {STAGE_LABEL_MAP[source.processingStage ?? "QUEUED"]}
                            </span>
                          </>
                        )}
                      </div>
                    ) : (
                      <span className="text-body-regular text-text-primary tabular-nums">
                        {source.chunkCount.toLocaleString()}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-body-regular text-text-secondary">
                      {formatDate(source.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div
                      className="flex items-center justify-end gap-1"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiEyeLine}
                        aria-label={`View details for ${source.name}`}
                        onClick={() => onSelectSource(source)}
                      />
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiRefreshLine}
                        aria-label={`Reprocess ${source.name}`}
                        disabled={isBusy}
                        onClick={() => onReprocessSource(source)}
                      />
                      <Button
                        type="button"
                        size="small"
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiDeleteBinLine}
                        aria-label={`Delete ${source.name}`}
                        onClick={() => onDeleteSource(source)}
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
            Showing {sources.length} of {total} source{total === 1 ? "" : "s"}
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
