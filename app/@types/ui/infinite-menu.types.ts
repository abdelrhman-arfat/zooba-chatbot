import type { ReactNode } from "react";
import type { PaginatedData, PaginationParams } from "@/app/@types/api/pagination.types";
import type {
  SkeletonShimmerMode,
  SkeletonTone,
} from "@/app/@types/ui/skeleton.props";

export interface MenuItemBase {
  id: string | number;
  title: string;
  subtitle?: string;
  category?: string;
  image?: string;
  badge?: string;
  priceHalalat?: number;
  status?: "available" | "in_service" | "rented" | string;
  specs?: Record<string, string | number>;
}

export type MenuFetcherFn<T> = (
  params: Required<PaginationParams>,
) => Promise<PaginatedData<T>>;

export interface InfiniteMenuProps<T = MenuItemBase> {
  /** Initial page index (default: 1) */
  page?: number;
  /** Number of items to fetch per page (default: 10) */
  per_page?: number;
  /** Async fetcher called whenever opening or scrolling to bottom */
  fetcher: MenuFetcherFn<T>;
  /** Optional extractors if T does not conform to MenuItemBase */
  getItemId?: (item: T) => string | number;
  getItemTitle?: (item: T) => string;
  getItemSubtitle?: (item: T) => string | undefined;
  getItemImage?: (item: T) => string | undefined;
  getItemBadge?: (item: T) => string | undefined;
  getItemPrice?: (item: T) => number | undefined;

  /** Selected item (controlled) */
  selectedItem?: T | null;
  /** Selection callback */
  onSelect?: (item: T) => void;

  /** Custom trigger element or function */
  trigger?: ReactNode | ((props: { isOpen: boolean; selectedItem: T | null }) => ReactNode);
  /** Trigger placeholder label when nothing is selected */
  placeholder?: string;

  /** Custom item renderer for dropdown list */
  renderItem?: (item: T, options: { isSelected: boolean; isHovered: boolean }) => ReactNode;
  /** Custom preview panel renderer */
  renderPreview?: (item: T | null, isLoading: boolean) => ReactNode;

  /** Show live preview card alongside/inside menu */
  showPreview?: boolean;
  /** Preview position when open */
  previewPlacement?: "side" | "bottom" | "none";

  /** Allow live search input */
  searchable?: boolean;
  searchPlaceholder?: string;

  /** Skeleton tone: neutral | brand | navy */
  skeletonTone?: SkeletonTone;
  /**
   * Skeleton shimmer scope: `'shared'` (default) — one viewport-wide wave
   * across every skeleton in the dropdown; `'isolated'` — each skeleton has
   * its own self-contained, staggered wave.
   */
  skeletonShimmerMode?: SkeletonShimmerMode;
  /** Number of skeleton items to show during initial load (default: 5) */
  skeletonCount?: number;

  /** Container class */
  className?: string;
  /** Dropdown menu content class */
  menuClassName?: string;
  /** Dropdown max height (e.g., 'max-h-80') */
  maxHeight?: string;
  /** Disabled state */
  disabled?: boolean;
}

export interface ItemPreviewCardProps<T = MenuItemBase> {
  item: T | null;
  isLoading?: boolean;
  tone?: SkeletonTone;
  onBookNow?: (item: T) => void;
  className?: string;
  getItemTitle?: (item: T) => string;
  getItemSubtitle?: (item: T) => string | undefined;
  getItemImage?: (item: T) => string | undefined;
  getItemBadge?: (item: T) => string | undefined;
  getItemPrice?: (item: T) => number | undefined;
  getItemSpecs?: (item: T) => Record<string, string | number> | undefined;
}
