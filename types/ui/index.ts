import type React from "react";
import type { ImageProps } from "next/image";
import type { HTMLMotionProps, Variants } from "motion/react";

/* ─── Pagination ───────────────────────────────────────────────────────────── */
export * from "@/app/@types/ui/pagination.types";

/* ─── Skeleton ─────────────────────────────────────────────────────────────── */
export * from "@/app/@types/ui/skeleton.props";

/* ─── Infinite Menu ────────────────────────────────────────────────────────── */
export * from "@/app/@types/ui/infinite-menu.types";

/* ─── Category Mega Menu ───────────────────────────────────────────────────── */
export type CategoryGrandChild = {
  id: string | number;
  name: string | { [key: string]: string | undefined };
  href?: string;
};

export type CategoryChild = {
  id: string | number;
  name: string | { [key: string]: string | undefined };
  href?: string;
  children?: CategoryGrandChild[];
};

export type MainCategory = {
  id: string;
  name: string | { [key: string]: string | undefined };
  badge?: string | { [key: string]: string | undefined };
  href?: string;
  icon?: React.ReactNode;
  children?: CategoryChild[];
};

export interface CategoryMegaMenuProps {
  categories: MainCategory[];
  className?: string;
  overlayClassName?: string;
  onItemClick?: (item: MainCategory | CategoryChild | CategoryGrandChild) => void;
  openDelay?: number;
  closeDelay?: number;
}

export interface CategoryMenuProps {
  categories: MainCategory[];
  className?: string;
}

/* ─── Currency ─────────────────────────────────────────────────────────────── */
export interface CurrencyProps {
  code?: string;
  className?: string;
}

/* ─── Form Button ──────────────────────────────────────────────────────────── */
export interface FormButtonProps {
  text: React.ReactNode;
  loadingComponent?: React.ReactNode;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  isLoading?: boolean;
  isDisabled?: boolean;
  props?: React.ButtonHTMLAttributes<HTMLButtonElement>;
  className?: string;
}

/* ─── Start Icon ───────────────────────────────────────────────────────────── */
export interface StartIconProps {
  size?: number | string;
  className?: string;
}

/* ─── Responsive & Safe Images ─────────────────────────────────────────────── */
export interface ResponsiveSource {
  src: string;
  width: number;
  height: number;
  maxWidth?: number;
}

export interface ResponsiveImageProps
  extends Omit<React.ComponentProps<"img">, "src" | "width" | "height"> {
  sources?: ResponsiveSource[];
  src?: string;
  width?: number;
  height?: number;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  unoptimized?: boolean;
}

export interface SafeImageProps extends Omit<ImageProps, "src"> {
  src?: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  unoptimized?: boolean;
}

/* ─── Language Switcher ────────────────────────────────────────────────────── */
export interface LanguageSwitcherProps {
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/* ─── Scroll Area ──────────────────────────────────────────────────────────── */
export interface ScrollAreaProps<T = unknown> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  getItemKey?: (item: T, index: number) => string | number;
  className?: string;
  itemClassName?: string;
  trackClassName?: string;
  showArrows?: boolean;
  animate?: boolean;
  containerVariants?: Variants;
  itemVariants?: Variants;
  isItemAnimated?: (item: T, index: number) => boolean;
  viewport?: HTMLMotionProps<"div">["viewport"];
  containerMotionProps?: HTMLMotionProps<"div">;
  itemMotionProps?: HTMLMotionProps<"div">;
}

/* ─── Search Box ───────────────────────────────────────────────────────────── */
export type SearchStatus =
  | "idle"
  | "loading"
  | "resolved"
  | "empty"
  | "success"
  | "error";
export type SearchDelayRange = { min: number; max: number };
export type SearchFetcher<T> = (query: string) => Promise<T[]>;

export interface SearchBoxProps<T = unknown> {
  open?: boolean;
  onFocus?: () => void;
  onClose?: () => void;
  fetcher: SearchFetcher<T>;
  renderItem: (
    item: T,
    options?: { isSelected?: boolean; isHovered?: boolean },
  ) => React.ReactNode;
  getItemKey?: (item: T) => string | number;
  onItemClickListener?: (item: T) => void;
  renderHeader?: ((items: T[]) => React.ReactNode) | React.ReactNode;
  emptyLabel?: string;
  placeholder?: string;
  searchDelayRange?: SearchDelayRange;
  skeletonCount?: number;
  className?: string;
}

/* ─── Signature Pad ────────────────────────────────────────────────────────── */
export interface SignaturePadProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  error?: string;
  className?: string;
}

/* ─── Animated Slider ──────────────────────────────────────────────────────── */
export interface AnimatedSliderProps<T = unknown> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  visibleItems?: number;
  gap?: number;
  autoplay?: boolean;
  interval?: number;
  showArrows?: boolean;
  className?: string;
}
