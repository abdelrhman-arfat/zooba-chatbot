"use client";

import React, { useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Locale } from "@/app/constants/locale";
import { cn } from "@/lib/utils";
import type { PaginationProps } from "@/app/types/ui/pagination.types";

export type { PaginationProps };

type PaginationItem = number | "ellipsis-left" | "ellipsis-right";

/**
 * Reusable, accessible Pagination component.
 *
 * Supports both standard and Laravel-style API naming:
 * - `latest_page` or `totalPages` or `last_page`
 * - `current_page` or `currentPage`
 * - `total_items` or `totalItems`
 * - `per_page` or `itemsPerPage`
 * - `onPageChange` or `onChange`
 *
 * ### Examples:
 * ```tsx
 * // Using latest_page for up to 30 pages
 * <Pagination
 *   current_page={11}
 *   latest_page={30}
 *   onPageChange={(page) => setCurrentPage(page)}
 * />
 * // Renders: 1 ... 10 11 12 ... 30
 *
 * // Near beginning:
 * <Pagination current_page={2} latest_page={30} onPageChange={setPage} />
 * // Renders: 1 2 3 4 5 ... 30
 * ```
 */
export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  current_page,
  totalPages,
  latest_page,
  last_page,
  onPageChange,
  onChange,
  totalItems,
  total_items,
  itemsPerPage,
  per_page,
  siblingCount = 1,
  showSummary = true,
  showFirstLast = false,
  className,
}) => {
  const locale = useLocale();
  const isAr = locale === Locale.AR;
  const t = useTranslations("common");

  // Normalize aliases
  const resolvedTotalPages = Math.max(
    1,
    latest_page ?? totalPages ?? last_page ?? 1,
  );

  const rawCurrentPage = currentPage ?? current_page ?? 1;
  const resolvedCurrentPage = Math.max(
    1,
    Math.min(rawCurrentPage, resolvedTotalPages),
  );

  const resolvedTotalItems = totalItems ?? total_items;
  const resolvedPerPage = itemsPerPage ?? per_page ?? 1;

  const handlePageSelect = (page: number) => {
    if (page === resolvedCurrentPage || page < 1 || page > resolvedTotalPages) {
      return;
    }
    onPageChange?.(page);
    onChange?.(page);
  };

  // Calculate start & end indices for items summary
  const startItem = resolvedTotalItems
    ? Math.min(
        (resolvedCurrentPage - 1) * resolvedPerPage + 1,
        resolvedTotalItems,
      )
    : 0;
  const endItem = resolvedTotalItems
    ? Math.min(resolvedCurrentPage * resolvedPerPage, resolvedTotalItems)
    : 0;

  /**
   * Smart page range generation:
   * Returns an array of page numbers and ellipsis tokens:
   * e.g. [1, 2, 3, 4, 5, 'ellipsis-right', 30]
   * or [1, 'ellipsis-left', 10, 11, 12, 'ellipsis-right', 30]
   * or [1, 'ellipsis-left', 26, 27, 28, 29, 30]
   */
  const paginationRange = useMemo<PaginationItem[]>(() => {
    // Total numbers to display:
    // first + last + current + 2*siblings + 2*ellipses = 2*siblings + 5
    const totalPageNumbers = siblingCount * 2 + 5;

    // Case 1: Total pages is less than the page numbers we want to show
    if (resolvedTotalPages <= totalPageNumbers) {
      return Array.from({ length: resolvedTotalPages }, (_, i) => i + 1);
    }

    const leftSiblingIndex = Math.max(
      resolvedCurrentPage - siblingCount,
      1,
    );
    const rightSiblingIndex = Math.min(
      resolvedCurrentPage + siblingCount,
      resolvedTotalPages,
    );

    // Don't show ellipsis if there is only 1 number gap between sibling and boundary
    const shouldShowLeftEllipsis = leftSiblingIndex > 2;
    const shouldShowRightEllipsis = rightSiblingIndex < resolvedTotalPages - 1;

    const firstPageIndex = 1;
    const lastPageIndex = resolvedTotalPages;

    // Case 2: No left ellipsis, only right ellipsis (near the start)
    // Example: 1, 2, 3, 4, 5, ..., 30
    if (!shouldShowLeftEllipsis && shouldShowRightEllipsis) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
      return [...leftRange, "ellipsis-right", lastPageIndex];
    }

    // Case 3: No right ellipsis, only left ellipsis (near the end)
    // Example: 1, ..., 26, 27, 28, 29, 30
    if (shouldShowLeftEllipsis && !shouldShowRightEllipsis) {
      const rightItemCount = 3 + 2 * siblingCount;
      const start = resolvedTotalPages - rightItemCount + 1;
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => start + i,
      );
      return [firstPageIndex, "ellipsis-left", ...rightRange];
    }

    // Case 4: Both left and right ellipsis (in the middle)
    // Example: 1, ..., 10, 11, 12, ..., 30
    if (shouldShowLeftEllipsis && shouldShowRightEllipsis) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i,
      );
      return [
        firstPageIndex,
        "ellipsis-left",
        ...middleRange,
        "ellipsis-right",
        lastPageIndex,
      ];
    }

    return [];
  }, [resolvedTotalPages, resolvedCurrentPage, siblingCount]);

  if (resolvedTotalPages <= 1 && !resolvedTotalItems) {
    return null;
  }

  return (
    <div
      role="navigation"
      aria-label="Pagination Navigation"
      className={cn(
        "flex flex-col sm:flex-row items-center justify-between gap-4 py-4 w-full select-none",
        className,
      )}
    >
      {/* Items count summary */}
      {showSummary && resolvedTotalItems !== undefined && (
        <div className="text-xs text-neutral-500 font-medium order-2 sm:order-1">
          <span>
            {t.rich("showingItems", {
              start: startItem,
              end: endItem,
              total: resolvedTotalItems,
              strong: (chunks) => (
                <strong className="text-neutral-900 font-bold">{chunks}</strong>
              ),
            })}
          </span>
        </div>
      )}

      {/* Pages Controls */}
      {resolvedTotalPages > 1 && (
        <nav
          aria-label="Pagination pages"
          className="flex items-center gap-1 sm:gap-1.5 order-1 sm:order-2 flex-wrap justify-center"
        >
          {/* Optional First Page (<<) fast jump */}
          {showFirstLast && (
            <button
              type="button"
              onClick={() => handlePageSelect(1)}
              disabled={resolvedCurrentPage <= 1}
              aria-label={t("firstPage") || "First page"}
              title={t("firstPage") || "First page"}
              className="flex size-8.5 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:border-neutral-300 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none cursor-pointer"
            >
              {isAr ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
            </button>
          )}

          {/* Previous Page (<) button */}
          <button
            type="button"
            onClick={() => handlePageSelect(resolvedCurrentPage - 1)}
            disabled={resolvedCurrentPage <= 1}
            aria-label={t("previousPage")}
            title={t("previousPage")}
            className="flex size-8.5 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition-colors hover:bg-neutral-50 hover:border-neutral-300 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none cursor-pointer shadow-2xs"
          >
            {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          {/* Page numbers & interactive Ellipses */}
          <div className="flex items-center gap-1">
            {paginationRange.map((page, index) => {
              if (page === "ellipsis-left") {
                const jumpTarget = Math.max(1, resolvedCurrentPage - 5);
                return (
                  <button
                    key={`ellipsis-left-${index}`}
                    type="button"
                    onClick={() => handlePageSelect(jumpTarget)}
                    aria-label={`Jump back 5 pages to page ${jumpTarget}`}
                    title={`Jump back to page ${jumpTarget}`}
                    className="group relative flex size-8.5 items-center justify-center rounded-xl text-xs text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-all cursor-pointer select-none"
                  >
                    <MoreHorizontal
                      size={14}
                      className="group-hover:hidden transition-transform"
                    />
                    <span className="hidden group-hover:inline text-[11px] font-bold text-neutral-800">
                      {isAr ? "»" : "«"}
                    </span>
                  </button>
                );
              }

              if (page === "ellipsis-right") {
                const jumpTarget = Math.min(
                  resolvedTotalPages,
                  resolvedCurrentPage + 5,
                );
                return (
                  <button
                    key={`ellipsis-right-${index}`}
                    type="button"
                    onClick={() => handlePageSelect(jumpTarget)}
                    aria-label={`Jump forward 5 pages to page ${jumpTarget}`}
                    title={`Jump forward to page ${jumpTarget}`}
                    className="group relative flex size-8.5 items-center justify-center rounded-xl text-xs text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-all cursor-pointer select-none"
                  >
                    <MoreHorizontal
                      size={14}
                      className="group-hover:hidden transition-transform"
                    />
                    <span className="hidden group-hover:inline text-[11px] font-bold text-neutral-800">
                      {isAr ? "«" : "»"}
                    </span>
                  </button>
                );
              }

              const isCurrent = page === resolvedCurrentPage;

              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => handlePageSelect(page)}
                  aria-label={t("pageLabel", { page })}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "flex size-8.5 items-center justify-center rounded-xl text-xs font-semibold transition-all duration-150 focus:outline-none cursor-pointer select-none",
                    isCurrent
                      ? "bg-neutral-900 text-white shadow-xs ring-1 ring-neutral-900 font-bold"
                      : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300 shadow-2xs",
                  )}
                >
                  {page}
                </button>
              );
            })}
          </div>

          {/* Next Page (>) button */}
          <button
            type="button"
            onClick={() => handlePageSelect(resolvedCurrentPage + 1)}
            disabled={resolvedCurrentPage >= resolvedTotalPages}
            aria-label={t("nextPage")}
            title={t("nextPage")}
            className="flex size-8.5 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 transition-colors hover:bg-neutral-50 hover:border-neutral-300 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none cursor-pointer shadow-2xs"
          >
            {isAr ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>

          {/* Optional Last Page (>>) fast jump */}
          {showFirstLast && (
            <button
              type="button"
              onClick={() => handlePageSelect(resolvedTotalPages)}
              disabled={resolvedCurrentPage >= resolvedTotalPages}
              aria-label={t("lastPage") || "Last page"}
              title={t("lastPage") || "Last page"}
              className="flex size-8.5 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:border-neutral-300 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none cursor-pointer"
            >
              {isAr ? <ChevronsLeft size={15} /> : <ChevronsRight size={15} />}
            </button>
          )}
        </nav>
      )}
    </div>
  );
};

export default Pagination;
