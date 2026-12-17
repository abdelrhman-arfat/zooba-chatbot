"use client";

import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import {
  RiDeleteBinLine,
  RiErrorWarningLine,
  RiRefreshLine,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
} from "@/components/base/drawer/drawer";
import { ProgressBar } from "@/components/base/progress/progress";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import type { ProcessingJobStatus } from "@/lib/db/models/processing-job.model";
import type {
  SourceProcessingStage,
  SourceStatus,
} from "@/lib/db/models/source.model";
import type {
  SerializedProcessingJob,
  SerializedSource,
} from "@/lib/services/source.service";

export interface KbSourceDetailsDrawerProps {
  source: SerializedSource | null;
  onClose: () => void;
  onReprocess: (source: SerializedSource) => void;
  onDelete: (source: SerializedSource) => void;
  isReprocessing: boolean;
}

const SOURCE_STATUS_COLORS: Record<SourceStatus, ChipColor> = {
  PENDING: "neutral",
  QUEUED: "yellow",
  PROCESSING: "blue",
  READY: "lime",
  FAILED: "rose",
  DELETED: "neutral",
};

const JOB_STATUS_COLORS: Record<ProcessingJobStatus, ChipColor> = {
  PENDING: "neutral",
  ACTIVE: "blue",
  COMPLETED: "lime",
  FAILED: "rose",
};

const STAGE_LABEL_MAP: Record<SourceProcessingStage, string> = {
  QUEUED: "Waiting in queue",
  EXTRACTING: "Extracting document text",
  CHUNKING: "Splitting into semantic chunks",
  EMBEDDING: "Generating chunk embeddings",
  COMPLETED: "Completed",
  FAILED: "Failed",
};

const ACTIVE_STATUSES = new Set<SourceStatus>(["PENDING", "QUEUED", "PROCESSING"]);

function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Slide-over drawer displaying source metadata, failure reason, and BullMQ job history.
 */
export function KbSourceDetailsDrawer({
  source,
  onClose,
  onReprocess,
  onDelete,
  isReprocessing,
}: KbSourceDetailsDrawerProps) {
  const { data, isLoading } = useQuery({
    queryKey: ["source-detail", source?.id],
    enabled: Boolean(source?.id),
    queryFn: async () => {
      const response = await axios.get<{
        source: SerializedSource;
        jobs: SerializedProcessingJob[];
      }>(`/api/sources/${source!.id}`);
      return response.data;
    },
    refetchInterval: (query) => {
      const currentStatus = query.state.data?.source.status ?? source?.status;
      return currentStatus && ACTIVE_STATUSES.has(currentStatus) ? 1000 : false;
    },
  });

  const activeSource = data?.source ?? source;
  const jobs = data?.jobs ?? [];
  const isActivelyIngesting = Boolean(
    activeSource && ACTIVE_STATUSES.has(activeSource.status)
  );
  const isBusy = isActivelyIngesting || isReprocessing;

  return (
    <Drawer
      isOpen={Boolean(source)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      placement="end"
      size="md"
    >
      <DrawerHeader
        title={activeSource?.name ?? "Source Details"}
        description={
          activeSource?.type === "url"
            ? "Web page knowledge source"
            : "Uploaded document knowledge source"
        }
      />

      <DrawerBody>
        {activeSource ? (
          <div className="flex flex-col gap-6">
            {activeSource.status === "FAILED" && activeSource.processingError ? (
              <div className="flex items-start gap-3 rounded-2xl border border-border-error-default bg-background-secondary-default p-4">
                <RiErrorWarningLine
                  className="mt-0.5 size-5 shrink-0 text-text-error-primary"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <p className="text-body-medium text-text-error-primary">
                    Ingestion Failed
                  </p>
                  <p className="text-body-regular text-text-secondary">
                    {activeSource.processingError}
                  </p>
                </div>
              </div>
            ) : null}

            {isActivelyIngesting ? (
              <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
                {activeSource.totalChunks > 0 ? (
                  <ProgressBar
                    label={
                      STAGE_LABEL_MAP[activeSource.processingStage ?? "EMBEDDING"]
                    }
                    value={Math.round(
                      (activeSource.processedChunks / activeSource.totalChunks) * 100
                    )}
                    description={`${activeSource.processedChunks.toLocaleString()} of ${activeSource.totalChunks.toLocaleString()} chunks embedded and indexed`}
                  />
                ) : (
                  <ProgressBar
                    label={
                      STAGE_LABEL_MAP[activeSource.processingStage ?? "QUEUED"]
                    }
                    isIndeterminate
                    description="Preparing chunks for embedding..."
                  />
                )}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
              <div className="flex flex-col gap-1">
                <span className="text-caption-1-semibold text-text-tertiary">
                  Status
                </span>
                <div>
                  <Chip color={SOURCE_STATUS_COLORS[activeSource.status]}>
                    {activeSource.status}
                  </Chip>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-caption-1-semibold text-text-tertiary">
                  Indexed Chunks
                </span>
                <span className="text-body-medium text-text-primary">
                  {activeSource.chunkCount.toLocaleString()}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-caption-1-semibold text-text-tertiary">
                  Type
                </span>
                <span className="text-body-regular uppercase text-text-primary">
                  {activeSource.type}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-caption-1-semibold text-text-tertiary">
                  MIME Type
                </span>
                <span className="truncate text-body-regular text-text-primary">
                  {activeSource.mimeType ?? "—"}
                </span>
              </div>

              {activeSource.url ? (
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-caption-1-semibold text-text-tertiary">
                    Source URL
                  </span>
                  <a
                    href={activeSource.url}
                    target="_blank"
                    rel="noreferrer"
                    dir="ltr"
                    className="truncate text-body-regular text-text-primary underline"
                  >
                    {activeSource.url}
                  </a>
                </div>
              ) : null}

              <div className="flex flex-col gap-1">
                <span className="text-caption-1-semibold text-text-tertiary">
                  Created
                </span>
                <span className="text-caption-1-regular text-text-secondary">
                  {formatTimestamp(activeSource.createdAt)}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-caption-1-semibold text-text-tertiary">
                  Updated
                </span>
                <span className="text-caption-1-regular text-text-secondary">
                  {formatTimestamp(activeSource.updatedAt)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-headline-medium text-text-primary">
                Processing Job History
              </h3>

              {isLoading ? (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-14 w-full rounded-xl" />
                  <Skeleton className="h-14 w-full rounded-xl" />
                </div>
              ) : jobs.length === 0 ? (
                <p className="text-body-regular text-text-secondary">
                  No processing jobs recorded yet.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {jobs.map((job) => (
                    <li
                      key={job.id}
                      className="flex flex-col gap-1.5 rounded-2xl border border-separator-border bg-background-primary-default p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-body-medium text-text-primary">
                          {job.type}
                        </span>
                        <Chip color={JOB_STATUS_COLORS[job.status]}>
                          {job.status}
                        </Chip>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-caption-1-regular text-text-secondary">
                        <span>Attempts: {job.attempts}</span>
                        {job.totalChunks > 0 ? (
                          <span className="tabular-nums">
                            Chunks: {job.processedChunks.toLocaleString()} /{" "}
                            {job.totalChunks.toLocaleString()}
                          </span>
                        ) : null}
                        <span>Started: {formatTimestamp(job.startedAt)}</span>
                        <span>Completed: {formatTimestamp(job.completedAt)}</span>
                      </div>
                      {job.error ? (
                        <p className="text-caption-1-regular text-text-error-primary">
                          {job.error}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </DrawerBody>

      <DrawerFooter>
        {activeSource ? (
          <>
            <Button
              type="button"
              variant="secondary"
              leadingIcon={RiDeleteBinLine}
              onClick={() => onDelete(activeSource)}
            >
              Delete
            </Button>
            <Button
              type="button"
              variant="primary"
              leadingIcon={RiRefreshLine}
              disabled={isBusy}
              onClick={() => onReprocess(activeSource)}
            >
              {isBusy ? "Processing..." : "Reprocess"}
            </Button>
          </>
        ) : null}
      </DrawerFooter>
    </Drawer>
  );
}
