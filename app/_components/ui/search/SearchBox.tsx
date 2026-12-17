"use client";

import React, { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { LoaderCircleIcon, SearchIcon } from "lucide-react";
import { SkeletonMenuItem } from "@/app/_components/ui/skeleton/SkeletonMenuItem";
import { cn } from "@/lib/utils";

/* ─── Constants ─────────────────────────────────────────────────────────────── */

/** Fake network latency: random delay between 400ms and 800ms. */
const DEFAULT_SEARCH_DELAY_RANGE = { min: 400, max: 800 } as const;
const DEFAULT_SKELETON_COUNT = 5;
/** Stagger between skeleton rows — capped so motion never waits >100ms. */
const SKELETON_STAGGER_MS = 25;

import type {
  SearchStatus,
  SearchDelayRange,
  SearchFetcher,
  SearchBoxProps,
} from "@/types/ui";
export type { SearchStatus, SearchDelayRange, SearchFetcher, SearchBoxProps };


/**
 * Reusable dummy/typeahead search box.
 *
 * Flow: user types → skeleton rows appear → random delay (default 400–800ms)
 * → items resolved by `fetcher` render via `renderItem`.
 *
 * ```tsx
 * <SearchBox
 *   open={isFocused}
 *   fetcher={searchService}      // (query) => Promise<Product[]>
 *   renderItem={(product) => <ProductRow product={product} />}
 *   getItemKey={(product) => product.id}
 *   onItemClickListener={(product) => router.push(`/products/${product.id}`)}
 * />
 * ```
 */
export const SearchBox = <T,>({
  open,
  onFocus,
  onClose,
  fetcher,
  renderItem,
  getItemKey,
  onItemClickListener,
  renderHeader,
  emptyLabel,
  placeholder,
  searchDelayRange = DEFAULT_SEARCH_DELAY_RANGE,
  skeletonCount = DEFAULT_SKELETON_COUNT,
  className,
}: SearchBoxProps<T>) => {
  const panelId = useId();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [items, setItems] = useState<T[]>([]);

  const hasQuery = query.trim().length > 0;
  const isLoading = status === "loading";

  /**
   * Whenever the query changes, immediately enter the skeleton state; the
   * effect below waits a random delay then resolves the fetcher.
   */
  const handleQueryChange = (value: string) => {
    setQuery(value);
    setStatus(value.trim() ? "loading" : "idle");
    setItems([]);
  };

  useEffect(() => {
    const q = query.trim();
    if (!fetcher || !q) return;

    const delay =
      searchDelayRange.min +
      Math.random() * (searchDelayRange.max - searchDelayRange.min);

    let isCancelled = false;

    const timer = setTimeout(async () => {
      try {
        const results = await fetcher(q);
        if (!isCancelled) {
          setStatus("success");
          setItems(Array.from(results ?? []));
        }
      } catch {
        if (!isCancelled) {
          setStatus("success");
          setItems([]);
        }
      }
    }, delay);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [query, fetcher, searchDelayRange]);

  const showPanel = open && hasQuery;

  return (
    <div className={cn("relative w-full", className)}>
      {/* Search pill */}
      <div
        className={cn(
          "relative z-50 flex h-10 items-center gap-4 rounded-3xl px-3 transition-colors bg-neutral-200/70 hover:bg-neutral-200",
        )}
      >
        {isLoading ? (
          <LoaderCircleIcon
            size={20}
            className="ml-3 shrink-0 animate-spin text-neutral-400"
          />
        ) : (
          <SearchIcon className="ml-3 shrink-0" />
        )}

        <input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onFocus={onFocus}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose?.();
          }}
          role="combobox"
          aria-expanded={showPanel}
          aria-haspopup="true"
          aria-controls={panelId}
          className="h-full w-full border-0 bg-transparent outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0"
        />
      </div>

      {/* Results panel: skeleton first, then the fetched items */}
      <AnimatePresence>
        {showPanel && (
          <m.div
            aria-busy={isLoading}
            id={panelId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-2xl border bg-white shadow-xl"
          >
            {renderHeader && (
              <header className="flex items-center justify-between border-b border-neutral-100 px-4 py-2.5">
                {typeof renderHeader === "function"
                  ? renderHeader(items)
                  : renderHeader}
              </header>
            )}

            <div className="flex flex-col p-1">
              {isLoading ? (
                Array.from({ length: skeletonCount }, (_, index) => (
                  // Isolated shimmer: rows wave immediately — first row at 0ms,
                  // each subsequent row staggered by 25ms so nothing waits
                  // more than 100ms before its motion starts.
                  <SkeletonMenuItem
                    key={index}
                    hasAvatar
                    shimmerMode="isolated"
                    animationDelay={`${index * SKELETON_STAGGER_MS}ms`}
                  />
                ))
              ) : items.length === 0 && emptyLabel ? (
                <p className="px-4 py-4 text-sm font-light text-neutral-500">
                  {emptyLabel}
                </p>
              ) : (
                items.map((item, index) => (
                  <div
                    key={
                      getItemKey
                        ? getItemKey(item)
                        : ((item as { id?: string | number })?.id ?? index)
                    }
                    onClick={() => {
                      onItemClickListener?.(item);
                      onClose?.();
                    }}
                    className="cursor-pointer rounded-xl px-3 py-2 transition-colors hover:bg-neutral-100"
                  >
                    {renderItem(item)}
                  </div>
                ))
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SearchBox;
