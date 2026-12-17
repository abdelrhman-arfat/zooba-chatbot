"use client";

import type { SkeletonGroupProps } from "@/app/types/ui/skeleton.props";
import { SkeletonContext } from "./skeleton.context";
import { cn } from "@/lib/utils";

/**
 * Accessible wrapper for any skeleton layout.
 * Announces the loading state once, while the shapes stay `aria-hidden`.
 *
 * ### shimmerMode propagation
 * Setting `shimmerMode` on `SkeletonGroup` makes all descendent `<Skeleton>`
 * elements inherit it automatically — no need to prop-drill to every child.
 *
 * ```tsx
 * // Every card inside gets isolated mode — just set it once on the group.
 * <SkeletonGroup label="Loading equipment" shimmerMode="isolated">
 *   {cards.map((_, i) => (
 *     <SkeletonCard key={i} animationDelay={`${i * 150}ms`} />
 *   ))}
 * </SkeletonGroup>
 * ```
 */
export function SkeletonGroup({
  label,
  children,
  className,
  shimmerMode = "shared",
  ...rest
}: SkeletonGroupProps) {
  return (
    <SkeletonContext.Provider value={{ shimmerMode }}>
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        className={cn(className)}
        {...rest}
      >
        <span className="sr-only">{label}</span>
        {children}
      </div>
    </SkeletonContext.Provider>
  );
}

export default SkeletonGroup;
