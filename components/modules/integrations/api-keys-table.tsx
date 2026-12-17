"use client";

import {
  RiCodeSSlashLine,
  RiForbidLine,
  RiKey2Line,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import type { ApiKeyStatus } from "@/lib/db/models/api-key.model";
import type { SerializedApiKey } from "@/lib/services/api-key.service";

export interface ApiKeysTableProps {
  apiKeys: SerializedApiKey[];
  isLoading: boolean;
  revokingId: string | null;
  onOpenEmbedCode: (apiKey: SerializedApiKey) => void;
  onRevokeKey: (apiKey: SerializedApiKey) => void;
}

const STATUS_COLOR_MAP: Record<ApiKeyStatus, ChipColor> = {
  ACTIVE: "lime",
  REVOKED: "neutral",
};

function formatDate(iso?: string): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Displays workspace public API keys with domain allowlists, usage timestamps,
 * embed snippet modal triggers, and revocation actions.
 */
export function ApiKeysTable({
  apiKeys,
  isLoading,
  revokingId,
  onOpenEmbedCode,
  onRevokeKey,
}: ApiKeysTableProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  }

  if (apiKeys.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default px-6 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl border border-border-button-default bg-background-secondary-default text-foreground-icon-secondary">
          <RiKey2Line className="size-6" />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-headline-medium text-text-primary">
            No public API keys yet
          </h3>
          <p className="max-w-md text-body-regular text-text-secondary">
            Create a domain-restricted API key to embed the AI chatbot widget on your website.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
      <Table aria-label="Public API keys">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn>Key Prefix</TableColumn>
          <TableColumn>Allowed Domains</TableColumn>
          <TableColumn>Status</TableColumn>
          <TableColumn>Last Used</TableColumn>
          <TableColumn>Created</TableColumn>
          <TableColumn className="text-end">Actions</TableColumn>
        </TableHeader>
        <TableBody items={apiKeys}>
          {(item) => (
            <TableRow id={item.id}>
              <TableCell>
                <span className="text-body-medium text-text-primary">
                  {item.name}
                </span>
              </TableCell>
              <TableCell>
                <code
                  dir="ltr"
                  className="rounded-md bg-background-secondary-default px-2 py-1 font-mono text-caption-1-regular text-text-primary"
                >
                  {item.keyPrefix}...
                </code>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1.5">
                  {item.allowedDomains.slice(0, 3).map((domain) => (
                    <Chip key={domain} color="neutral">
                      {domain}
                    </Chip>
                  ))}
                  {item.allowedDomains.length > 3 ? (
                    <Chip color="neutral">
                      +{item.allowedDomains.length - 3}
                    </Chip>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>
                <Chip color={STATUS_COLOR_MAP[item.status]}>
                  {item.status}
                </Chip>
              </TableCell>
              <TableCell>
                <span className="text-body-regular text-text-secondary">
                  {formatDate(item.lastUsedAt)}
                </span>
              </TableCell>
              <TableCell>
                <span className="text-body-regular text-text-secondary">
                  {formatDate(item.createdAt)}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    size="small"
                    variant="secondary"
                    leadingIcon={RiCodeSSlashLine}
                    onClick={() => onOpenEmbedCode(item)}
                  >
                    Embed Code
                  </Button>
                  {item.status === "ACTIVE" ? (
                    <Button
                      size="small"
                      variant="ghost"
                      leadingIcon={RiForbidLine}
                      disabled={revokingId === item.id}
                      onClick={() => onRevokeKey(item)}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
