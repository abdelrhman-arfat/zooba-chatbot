"use client";

import type {
  SkeletonProps,
  SkeletonShape,
  SkeletonShimmerMode,
  SkeletonTone,
} from "@/app/types/ui/skeleton.props";
import { useSkeletonContext } from "./skeleton.context";
import { cn } from "@/lib/utils";

// ─── Tone palettes ────────────────────────────────────────────────────────────

/**
 * `shared` mode gradient — used with `background-attachment: fixed`.
 * All skeletons in the viewport share one coherent wave phase.
 * 5-stop bell-curve: base → fade-in → peak → fade-out → base
 */
const sharedToneStyles: Record<SkeletonTone, string> = {
  neutral:
    "bg-[linear-gradient(105deg,var(--color-main-100)_0%,var(--color-main-100)_36%,rgb(255_255_255_/_0.05)_44%,rgb(255_255_255_/_0.08)_50%,rgb(255_255_255_/_0.05)_56%,var(--color-main-100)_64%,var(--color-main-100)_100%)] dark:bg-[linear-gradient(105deg,var(--color-main-600)_0%,var(--color-main-600)_36%,rgb(255_255_255_/_0.02)_44%,rgb(255_255_255_/_0.04)_50%,rgb(255_255_255_/_0.02)_56%,var(--color-main-600)_64%,var(--color-main-600)_100%)]",
  brand:
    "bg-[linear-gradient(105deg,var(--color-main-200)_0%,var(--color-main-200)_36%,rgb(255_255_255_/_0.08)_44%,rgb(255_255_255_/_0.12)_50%,rgb(255_255_255_/_0.08)_56%,var(--color-main-200)_64%,var(--color-main-200)_100%)] dark:bg-[linear-gradient(105deg,var(--color-main-500)_0%,var(--color-main-500)_36%,rgb(255_255_255_/_0.04)_44%,rgb(255_255_255_/_0.07)_50%,rgb(255_255_255_/_0.04)_56%,var(--color-main-500)_64%,var(--color-main-500)_100%)]",
  navy: "bg-[linear-gradient(105deg,var(--color-main-300)_0%,var(--color-main-300)_36%,rgb(255_255_255_/_0.1)_44%,rgb(255_255_255_/_0.16)_50%,rgb(255_255_255_/_0.1)_56%,var(--color-main-300)_64%,var(--color-main-300)_100%)] dark:bg-[linear-gradient(105deg,var(--color-main-400)_0%,var(--color-main-400)_36%,rgb(255_255_255_/_0.06)_44%,rgb(255_255_255_/_0.1)_50%,rgb(255_255_255_/_0.06)_56%,var(--color-main-400)_64%,var(--color-main-400)_100%)]",
};

/**
 * `isolated` mode gradient — used with `background-attachment: local`.
 * Each element sweeps within its own bounds independently.
 * Middle-ground 5-stop bell-curve: ~35% wide highlight, moderate opacity.
 */
const isolatedToneStyles: Record<SkeletonTone, string> = {
  neutral:
    "bg-[linear-gradient(105deg,var(--color-main-100)_0%,var(--color-main-100)_28%,rgb(255_255_255_/_0.05)_40%,rgb(255_255_255_/_0.12)_50%,rgb(255_255_255_/_0.05)_60%,var(--color-main-100)_72%,var(--color-main-100)_100%)] dark:bg-[linear-gradient(105deg,var(--color-main-600)_0%,var(--color-main-600)_28%,rgb(255_255_255_/_0.02)_40%,rgb(255_255_255_/_0.07)_50%,rgb(255_255_255_/_0.02)_60%,var(--color-main-600)_72%,var(--color-main-600)_100%)]",
  brand:
    "bg-[linear-gradient(105deg,var(--color-main-200)_0%,var(--color-main-200)_28%,rgb(255_255_255_/_0.08)_40%,rgb(255_255_255_/_0.16)_50%,rgb(255_255_255_/_0.08)_60%,var(--color-main-200)_72%,var(--color-main-200)_100%)] dark:bg-[linear-gradient(105deg,var(--color-main-500)_0%,var(--color-main-500)_28%,rgb(255_255_255_/_0.04)_40%,rgb(255_255_255_/_0.09)_50%,rgb(255_255_255_/_0.04)_60%,var(--color-main-500)_72%,var(--color-main-500)_100%)]",
  navy: "bg-[linear-gradient(105deg,var(--color-main-300)_0%,var(--color-main-300)_28%,rgb(255_255_255_/_0.1)_40%,rgb(255_255_255_/_0.18)_50%,rgb(255_255_255_/_0.1)_60%,var(--color-main-300)_72%,var(--color-main-300)_100%)] dark:bg-[linear-gradient(105deg,var(--color-main-400)_0%,var(--color-main-400)_28%,rgb(255_255_255_/_0.06)_40%,rgb(255_255_255_/_0.11)_50%,rgb(255_255_255_/_0.06)_60%,var(--color-main-400)_72%,var(--color-main-400)_100%)]",
};

const staticToneStyles: Record<SkeletonTone, string> = {
  neutral: "bg-main-100 dark:bg-main-600",
  brand: "bg-main-200 dark:bg-main-500",
  navy: "bg-main-300 dark:bg-main-400",
};

// ─── Shape ────────────────────────────────────────────────────────────────────

const shapeStyles: Record<SkeletonShape, string> = {
  rect: "rounded-xl",
  text: "h-4 rounded-md",
  circle: "aspect-square rounded-full",
  pill: "h-10 rounded-full",
};

// ─── Shimmer class sets ───────────────────────────────────────────────────────

/**
 * `shared` mode — `bg-fixed` (viewport-locked).
 * One wave across all skeletons. Animation duration: 4s linear.
 */
const sharedSheenStyles = cn(
  "bg-size-[200%_100%] bg-fixed bg-position-[200%_0]",
  "animate-shimmer",
  "rtl:[animation-direction:reverse]",
  "motion-reduce:animate-none motion-reduce:bg-main-100 dark:motion-reduce:bg-main-600",
);

/**
 * `isolated` mode — `bg-local` (element-locked).
 * Each skeleton sweeps within its own bounding box.
 * Animation duration: 1.8s ease-in-out — snappier to highlight separation.
 */
const isolatedSheenStyles = cn(
  "bg-size-[300%_100%] bg-local bg-position-[150%_0]",
  "animate-shimmer-local",
  "rtl:[animation-direction:reverse]",
  "motion-reduce:animate-none motion-reduce:bg-main-100 dark:motion-reduce:bg-main-600",
);

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Base skeleton primitive.
 *
 * ### `shimmerMode` prop
 * | Value | Effect |
 * |---|---|
 * | `'shared'` (default) | `background-attachment: fixed` — one coherent viewport wave across all skeletons. |
 * | `'isolated'` | `background-attachment: local` — each element has its own wave contained within its bounds. |
 *
 * **Inherits from `<SkeletonGroup shimmerMode="...">` when not explicitly set.**
 *
 * ### Staggered grid example
 * ```tsx
 * <SkeletonGroup label="Loading" shimmerMode="isolated">
 *   {Array.from({ length: 6 }).map((_, i) => (
 *     <SkeletonCard key={i} animationDelay={`${i * 150}ms`} />
 *   ))}
 * </SkeletonGroup>
 * ```
 */
export function Skeleton({
  shape = "rect",
  tone = "neutral",
  width,
  height,
  animated = true,
  shimmerMode: shimmerModeProp,
  animationDelay,
  className,
  style,
  ...rest
}: SkeletonProps) {
  // Fall back to the nearest SkeletonGroup context value if not explicitly set
  const ctx = useSkeletonContext();
  const resolvedMode: SkeletonShimmerMode = shimmerModeProp ?? ctx.shimmerMode;
  const isIsolated = resolvedMode === "isolated";

  const gradientStyles = isIsolated
    ? isolatedToneStyles[tone]
    : sharedToneStyles[tone];

  const sheenStyles = isIsolated ? isolatedSheenStyles : sharedSheenStyles;

  const computedStyle =
    animated && isIsolated && animationDelay
      ? { animationDelay, width, height, ...style }
      : { width, height, ...style };

  return (
    <div
      aria-hidden="true"
      className={cn(
        shapeStyles[shape],
        animated ? cn(gradientStyles, sheenStyles) : staticToneStyles[tone],
        className,
      )}
      style={computedStyle}
      {...rest}
    />
  );
}

export default Skeleton;
