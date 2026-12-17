import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

export type SkeletonShape = "rect" | "text" | "circle" | "pill";

export type SkeletonTone = "neutral" | "brand" | "navy";

/**
 * Controls the shimmer wave scope:
 * - `'shared'` (default) — `background-attachment: fixed` creates one
 *   coherent wave that sweeps all skeletons in the viewport together.
 * - `'isolated'` — `background-attachment: local` gives every skeleton
 *   its own wave that starts and ends within its own bounds. Pair with
 *   `animationDelay` for staggered cascading effects across cards/rows.
 */
export type SkeletonShimmerMode = "shared" | "isolated";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  shape?: SkeletonShape;
  tone?: SkeletonTone;
  width?: string | number;
  height?: string | number;
  /** Disable the shimmer animation entirely (still respects `prefers-reduced-motion`). */
  animated?: boolean;
  /**
   * `'shared'` (default) — viewport-locked gradient, one wave across the whole layout.
   * `'isolated'` — per-element wave contained within the element's own bounds.
   */
  shimmerMode?: SkeletonShimmerMode;
  /**
   * CSS `animation-delay` value applied when `shimmerMode='isolated'` to create
   * staggered effects between siblings. E.g. `'0.2s'`, `'400ms'`.
   */
  animationDelay?: CSSProperties["animationDelay"];
}

export interface SkeletonTextProps
  extends Omit<SkeletonProps, "shape" | "width" | "height"> {
  lines?: number;
  /** Width of the final line, so paragraphs don't look like solid blocks. */
  lastLineWidth?: string;
  /**
   * When `shimmerMode='isolated'`, the step (in ms) added to each successive
   * line's `animationDelay` for a cascade waterfall effect.
   * @default 80
   */
  lineDelayStepMs?: number;
}

export interface SkeletonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Translated, screen-reader-only status label. */
  label: string;
  children: ReactNode;
  /**
   * Propagate a default `shimmerMode` to all child `<Skeleton>` components
   * without needing to pass it individually. Children that explicitly set
   * their own `shimmerMode` will override this.
   */
  shimmerMode?: SkeletonShimmerMode;
}
