import type { SkeletonShimmerMode, SkeletonTone } from "@/app/types/ui/skeleton.props";
import { Skeleton } from "@/app/_components/ui/skeleton/Skeleton";
import { cn } from "@/lib/utils";

interface SkeletonMenuItemProps {
  tone?: SkeletonTone;
  hasAvatar?: boolean;
  className?: string;
  /**
   * `'shared'` (default) — viewport-locked wave.
   * `'isolated'` — self-contained wave; set `animationDelay` to stagger
   * multiple rows.
   */
  shimmerMode?: SkeletonShimmerMode;
  /**
   * Base delay for this menu-item row.
   * In isolated mode the internal elements cascade from this offset.
   */
  animationDelay?: string;
}

/**
 * High-fidelity placeholder for dropdown menu items.
 * Matches the exact height and layout of rendered menu rows.
 *
 * ### Staggered list
 * ```tsx
 * {Array.from({ length: 5 }).map((_, i) => (
 *   <SkeletonMenuItem
 *     key={i}
 *     shimmerMode="isolated"
 *     animationDelay={`${i * 100}ms`}
 *   />
 * ))}
 * ```
 */
export function SkeletonMenuItem({
  tone = "neutral",
  hasAvatar = true,
  className,
  shimmerMode,
  animationDelay,
}: SkeletonMenuItemProps) {
  const baseMs = animationDelay
    ? parseFloat(animationDelay) * (animationDelay.endsWith("ms") ? 1 : 1000)
    : 0;

  const delay = (offsetMs: number): string | undefined =>
    shimmerMode === "isolated" ? `${baseMs + offsetMs}ms` : undefined;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
        className,
      )}
    >
      {hasAvatar && (
        <Skeleton
          tone={tone}
          shape="rect"
          className="size-10 shrink-0 rounded-lg"
          shimmerMode={shimmerMode}
          animationDelay={delay(0)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton
          tone={tone}
          shape="text"
          className="h-4 w-3/5"
          shimmerMode={shimmerMode}
          animationDelay={delay(40)}
        />
        <Skeleton
          tone={tone}
          shape="text"
          className="h-3 w-2/5"
          shimmerMode={shimmerMode}
          animationDelay={delay(80)}
        />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Skeleton
          tone={tone}
          shape="pill"
          className="h-5 w-14"
          shimmerMode={shimmerMode}
          animationDelay={delay(60)}
        />
        <Skeleton
          tone={tone}
          shape="circle"
          className="size-4"
          shimmerMode={shimmerMode}
          animationDelay={delay(80)}
        />
      </div>
    </div>
  );
}

export default SkeletonMenuItem;
