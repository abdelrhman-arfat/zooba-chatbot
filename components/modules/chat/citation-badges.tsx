"use client";

import { RiBookOpenLine, RiExternalLinkLine } from "@remixicon/react";
import type { IMessageSource } from "@/lib/db/models/message.model";
import { cx } from "@/utils/cx";

interface CitationBadgesProps {
  sources: IMessageSource[];
  className?: string;
}

/**
 * Renders grounded Knowledge Base citation pills with source name, optional page number, and URL.
 */
export function CitationBadges({ sources, className }: CitationBadgesProps) {
  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className={cx("flex flex-wrap items-center gap-1.5 pt-1", className)}>
      <span className="text-caption-2-medium text-text-tertiary me-1">Sources:</span>
      {sources.map((source, index) => {
        const label = source.pageNumber
          ? `${source.sourceName} · p.${source.pageNumber}`
          : source.sourceName;

        if (source.originalUrl) {
          return (
            <a
              key={`${source.sourceId ?? source.sourceName}-${index}`}
              href={source.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-2.5 py-0.5 text-caption-2-medium text-text-secondary transition-colors hover:bg-background-secondary-hover hover:text-text-primary"
            >
              <RiBookOpenLine className="size-3 shrink-0" />
              <span>{label}</span>
              <RiExternalLinkLine className="size-3 shrink-0" />
            </a>
          );
        }

        return (
          <span
            key={`${source.sourceId ?? source.sourceName}-${index}`}
            className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-2.5 py-0.5 text-caption-2-medium text-text-secondary"
          >
            <RiBookOpenLine className="size-3 shrink-0" />
            <span>{label}</span>
          </span>
        );
      })}
    </div>
  );
}
