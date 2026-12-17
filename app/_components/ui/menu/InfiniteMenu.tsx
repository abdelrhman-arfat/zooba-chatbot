"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, m } from "motion/react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Layers,
  Package,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type {
  InfiniteMenuProps,
  MenuItemBase,
} from "@/app/types/ui/infinite-menu.types";
import { SkeletonMenuItem } from "@/app/_components/ui/skeleton/SkeletonMenuItem";
import { SkeletonPreviewCard } from "@/app/_components/ui/skeleton/SkeletonPreviewCard";
import { ItemPreviewCard } from "./ItemPreviewCard";
import { cn } from "@/lib/utils";

export function InfiniteMenu<T extends MenuItemBase = MenuItemBase>({
  page = 1,
  per_page = 10,
  fetcher,
  getItemId = (item: T) => item.id,
  getItemTitle = (item: T) => item.title,
  getItemSubtitle = (item: T) => item.subtitle,
  getItemImage = (item: T) => item.image,
  getItemBadge = (item: T) => item.badge,
  selectedItem: controlledSelectedItem,
  onSelect,
  trigger,
  placeholder,
  renderItem,
  renderPreview,
  showPreview = true,
  previewPlacement = "side",
  searchable = true,
  searchPlaceholder,
  skeletonTone = "neutral",
  skeletonShimmerMode = "shared",
  skeletonCount = 5,
  className,
  menuClassName,
  maxHeight = "max-h-80",
  disabled = false,
}: InfiniteMenuProps<T>) {
  const t = useTranslations("menu");

  const [isOpen, setIsOpen] = useState(false);
  const [internalSelected, setInternalSelected] = useState<T | null>(null);
  const [hoveredItem, setHoveredItem] = useState<T | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  // Pagination and data state
  const [items, setItems] = useState<T[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(page);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [hasNextPage, setHasNextPage] = useState<boolean>(true);

  // Loading and error states
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  const [, startTransition] = useTransition();

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeSelected = controlledSelectedItem !== undefined
    ? controlledSelectedItem
    : internalSelected;

  const currentPreviewItem = hoveredItem || activeSelected || items[0] || null;

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 280);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load first page
  const loadFirstPage = useCallback(
    async (searchTerm: string) => {
      setIsInitialLoading(true);
      setError(null);
      setCurrentPage(1);

      try {
        const response = await fetcher({
          page: 1,
          per_page,
          search: searchTerm,
        });

        startTransition(() => {
          setItems(response.items);
          setTotalItems(response.pagination.total_items);
          setTotalPages(response.pagination.total_pages);
          setCurrentPage(response.pagination.current_page);
          const more = Boolean(
            response.pagination.next_page_url ||
              response.pagination.current_page < response.pagination.total_pages,
          );
          setHasNextPage(more);
          setFocusedIndex(-1);
        });
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : t("errorLoading"),
        );
      } finally {
        setIsInitialLoading(false);
      }
    },
    [fetcher, per_page, t],
  );

  // Load next page
  const loadNextPage = useCallback(async () => {
    if (isLoadingMore || isInitialLoading || !hasNextPage) return;

    const nextPage = currentPage + 1;
    setIsLoadingMore(true);

    try {
      const response = await fetcher({
        page: nextPage,
        per_page,
        search: debouncedSearch,
      });

      startTransition(() => {
        setItems((prev) => {
          // Avoid duplicate items by ID
          const existingIds = new Set(prev.map((it) => String(getItemId(it))));
          const newUnique = response.items.filter(
            (it) => !existingIds.has(String(getItemId(it))),
          );
          return [...prev, ...newUnique];
        });
        setCurrentPage(response.pagination.current_page);
        setTotalPages(response.pagination.total_pages);
        setTotalItems(response.pagination.total_items);
        const more = Boolean(
          response.pagination.next_page_url ||
            response.pagination.current_page < response.pagination.total_pages,
        );
        setHasNextPage(more);
      });
    } catch {
      // Don't wipe items on load more error, allow retry
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoadingMore,
    isInitialLoading,
    hasNextPage,
    currentPage,
    fetcher,
    per_page,
    debouncedSearch,
    getItemId,
  ]);

  // Trigger loading when menu is opened or when search filter changes.
  // The fetch is deferred out of the effect body because `loadFirstPage`
  // updates state synchronously at its start, which React's lint rules treat
  // as a cascading render (`react-hooks/set-state-in-effect`).
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      loadFirstPage(debouncedSearch);
    }, 0);

    return () => clearTimeout(timer);
  }, [isOpen, debouncedSearch, loadFirstPage]);

  // Focus search input on open
  useEffect(() => {
    if (isOpen && searchable) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, searchable]);

  // Click outside listener
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // IntersectionObserver for infinite scroll sentinel
  useEffect(() => {
    if (!isOpen || !hasNextPage || isInitialLoading || isLoadingMore) return;

    const currentSentinel = sentinelRef.current;
    if (!currentSentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          loadNextPage();
        }
      },
      {
        root: scrollContainerRef.current,
        rootMargin: "80px",
        threshold: 0.1,
      },
    );

    observer.observe(currentSentinel);

    return () => {
      observer.disconnect();
    };
  }, [isOpen, hasNextPage, isInitialLoading, isLoadingMore, loadNextPage]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "Enter" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        break;
      case "ArrowDown":
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev < items.length - 1 ? prev + 1 : 0;
          if (items[next]) setHoveredItem(items[next]);
          return next;
        });
        break;
      case "ArrowUp":
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev > 0 ? prev - 1 : items.length - 1;
          if (items[next]) setHoveredItem(items[next]);
          return next;
        });
        break;
      case "Enter":
        e.preventDefault();
        if (focusedIndex >= 0 && items[focusedIndex]) {
          handleSelectItem(items[focusedIndex]);
        }
        break;
    }
  };

  const handleSelectItem = (item: T) => {
    setInternalSelected(item);
    onSelect?.(item);
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={cn("relative inline-block w-full text-start", className)}
    >
      {/* Trigger Button */}
      {typeof trigger === "function" ? (
        trigger({ isOpen, selectedItem: activeSelected })
      ) : trigger ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
        >
          {trigger}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          className={cn(
            "group flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-medium shadow-xs transition-all outline-none",
            "hover:border-ring/60 hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30",
            isOpen && "border-ring bg-muted/40 ring-3 ring-ring/30",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-foreground transition-colors group-hover:bg-primary/15">
              <Package className="size-4.5" />
            </div>

            <div className="flex min-w-0 flex-col text-start">
              <span className="text-[11px] font-medium text-muted-foreground">
                {placeholder || t("selectEquipment")}
              </span>
              {activeSelected ? (
                <span className="truncate text-sm font-semibold text-foreground">
                  {getItemTitle(activeSelected)}
                </span>
              ) : (
                <span className="truncate text-sm font-medium text-muted-foreground/70">
                  {t("selectEquipment")}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeSelected && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-foreground">
                <Sparkles className="size-3" />
                {t("available")}
              </span>
            )}
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                isOpen && "rotate-180 text-foreground",
              )}
            />
          </div>
        </button>
      )}

      {/* Dropdown Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <m.div
            initial={{ opacity: 0, scale: 0.98, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            role="listbox"
            className={cn(
              "absolute z-50 mt-2 flex flex-col gap-0 rounded-2xl border border-border/60 bg-card p-1.5 shadow-xl shadow-black/5 ring-1 ring-foreground/5 backdrop-blur-md supports-[backdrop-filter]:bg-card/85",
              showPreview && previewPlacement === "side"
                ? "w-full md:w-170 lg:w-185 md:flex-row md:items-stretch"
                : "w-full min-w-[320px]",
              menuClassName,
            )}
          >
            {/* List Section */}
            <div className="flex flex-1 flex-col min-w-0">
              {/* Search Bar Header */}
              {searchable && (
                <div className="relative mb-1.5 px-1">
                  <div className="relative flex items-center">
                    <Search className="absolute inset-s-3 size-4 text-muted-foreground pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={searchPlaceholder || t("searchPlaceholder")}
                      className={cn(
                        "w-full rounded-lg bg-muted/40 py-2 ps-9 pe-8 text-xs font-medium text-foreground placeholder:text-muted-foreground/70 outline-none transition-all",
                        "hover:bg-muted/60 focus:bg-muted focus:ring-2 focus:ring-ring/30",
                      )}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label={t("reset")}
                        className="absolute inset-e-2 flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Status Bar */}
              <div className="flex items-center justify-between px-2 py-1 text-[11px] font-medium text-muted-foreground mb-1">
                <span>
                  {totalItems > 0
                    ? t("itemsFound", { count: totalItems })
                    : t("loading")}
                </span>
                {totalPages > 0 && (
                  <span>
                    {t("pageIndicator", {
                      page: currentPage,
                      totalPages,
                    })}
                  </span>
                )}
              </div>

              {/* Scrollable Items Container */}
              <div
                ref={scrollContainerRef}
                className={cn(
                  "overflow-y-auto px-1 flex flex-col gap-1 divide-y-0",
                  maxHeight,
                )}
              >
                {/* Initial Loading Skeleton */}
                {isInitialLoading && (
                  <div className="flex flex-col gap-1 py-1">
                    {Array.from({ length: skeletonCount }).map((_, index) => (
                      <SkeletonMenuItem
                        key={index}
                        tone={skeletonTone}
                        shimmerMode={skeletonShimmerMode}
                        animationDelay={
                          skeletonShimmerMode === "isolated"
                            ? `${index * 120}ms`
                            : undefined
                        }
                        className="bg-muted/20"
                      />
                    ))}
                  </div>
                )}

                {/* Error State */}
                {!isInitialLoading && error && (
                  <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                      <AlertCircle className="size-5" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-foreground">
                        {error}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {t("error")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadFirstPage(debouncedSearch)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium hover:bg-muted/70"
                    >
                      <RotateCcw className="size-3" />
                      {t("retry")}
                    </button>
                  </div>
                )}

                {/* Empty State */}
                {!isInitialLoading && !error && items.length === 0 && (
                  <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
                    <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Package className="size-5" />
                    </div>
                    <p className="text-xs font-medium text-foreground">
                      {t("noResults")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t("tryDifferentSearch")}
                    </p>
                  </div>
                )}

                {/* Loaded Items */}
                {!isInitialLoading &&
                  items.map((item, index) => {
                    const id = getItemItemId(item, index, getItemId);
                    const isSelected = activeSelected
                      ? String(getItemId(activeSelected)) === String(id)
                      : false;
                    const isHovered =
                      hoveredItem
                        ? String(getItemId(hoveredItem)) === String(id)
                        : focusedIndex === index;

                    if (renderItem) {
                      return (
                        <div
                          key={id}
                          onClick={() => handleSelectItem(item)}
                          onMouseEnter={() => setHoveredItem(item)}
                          className="cursor-pointer rounded-lg transition-colors hover:bg-accent/60"
                        >
                          {renderItem(item, { isSelected, isHovered })}
                        </div>
                      );
                    }

                    const title = getItemTitle(item);
                    const subtitle = getItemSubtitle(item);
                    const badge = getItemBadge(item);
                    const image = getItemImage(item);

                    return (
                      <button
                        key={id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectItem(item)}
                        onMouseEnter={() => {
                          setHoveredItem(item);
                          setFocusedIndex(index);
                        }}
                        className={cn(
                          "group/item relative flex w-full items-center gap-3 rounded-lg p-2.5 text-start transition-colors outline-none",
                          "hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/40",
                          isSelected && "bg-accent font-semibold text-foreground",
                        )}
                      >
                        {/* Avatar / Thumbnail */}
                        <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted transition-colors group-hover/item:bg-muted/70">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={image}
                              alt={title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Layers className="size-5 text-muted-foreground group-hover/item:text-foreground" />
                          )}
                        </div>

                        {/* Title and Subtitle */}
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-xs font-medium text-foreground">
                            {title}
                          </span>
                          {subtitle && (
                            <span className="truncate text-[11px] text-muted-foreground">
                              {subtitle}
                            </span>
                          )}
                        </div>

                        {/* Badge & Selection Icon */}
                        <div className="flex shrink-0 items-center gap-2">
                          {badge && (
                            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                              {badge}
                            </span>
                          )}
                          {isSelected && (
                            <Check className="size-4 text-foreground" />
                          )}
                        </div>
                      </button>
                    );
                  })}

                {/* Bottom Load More Skeleton Indicator */}
                {isLoadingMore && (
                  <div className="flex flex-col gap-1 py-1">
                    <SkeletonMenuItem
                      tone={skeletonTone}
                      shimmerMode={skeletonShimmerMode}
                      animationDelay={
                        skeletonShimmerMode === "isolated" ? "0ms" : undefined
                      }
                      className="bg-muted/30"
                    />
                    <SkeletonMenuItem
                      tone={skeletonTone}
                      shimmerMode={skeletonShimmerMode}
                      animationDelay={
                        skeletonShimmerMode === "isolated" ? "120ms" : undefined
                      }
                      className="bg-muted/20"
                    />
                  </div>
                )}

                {/* Infinite Scroll Sentinel */}
                {hasNextPage && !isInitialLoading && (
                  <div
                    ref={sentinelRef}
                    className="h-4 w-full"
                    aria-hidden="true"
                  />
                )}

                {/* All items loaded footer */}
                {!hasNextPage && !isInitialLoading && items.length > 0 && (
                  <div className="p-3 text-center text-[11px] font-medium text-muted-foreground">
                    {t("allLoaded")} ({items.length})
                  </div>
                )}
              </div>
            </div>

            {/* Optional Side-By-Side Preview Panel */}
            {showPreview && previewPlacement === "side" && (
              <div className="hidden md:flex md:w-70 lg:w-80 shrink-0 ps-3 ms-2 flex-col justify-center">
                {renderPreview ? (
                  renderPreview(currentPreviewItem, isInitialLoading)
                ) : (
                  <div className="sticky top-2">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                      <span>{t("previewTitle")}</span>
                      {currentPreviewItem && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                          ID #{String(currentPreviewItem.id)}
                        </span>
                      )}
                    </div>
                    {isInitialLoading || !currentPreviewItem ? (
                      <SkeletonPreviewCard
                        tone={skeletonTone}
                        shimmerMode={skeletonShimmerMode}
                        animationDelay={
                          skeletonShimmerMode === "isolated" ? "80ms" : undefined
                        }
                      />
                    ) : (
                      <ItemPreviewCard
                        item={currentPreviewItem}
                        tone={skeletonTone}
                        onBookNow={() => handleSelectItem(currentPreviewItem)}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function getItemItemId<T>(
  item: T,
  index: number,
  getter?: (item: T) => string | number,
): string | number {
  if (getter) {
    try {
      return getter(item);
    } catch {
      // fallback
    }
  }
  return index;
}

export default InfiniteMenu;
