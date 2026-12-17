import type { SkeletonShimmerMode, SkeletonTone } from "@/app/types/ui/skeleton.props";
import { Skeleton } from "@/app/_components/ui/skeleton/Skeleton";
import { SkeletonText } from "@/app/_components/ui/skeleton/SkeletonText";
import { cn } from "@/lib/utils";

interface SkeletonCardProps {
  tone?: SkeletonTone;
  lines?: number;
  className?: string;
  /**
   * `'shared'` (default) — viewport-locked wave, all cards shimmer in sync.
   * `'isolated'` — each card has its own wave; combine with `animationDelay`
   * for a staggered cascade across a card grid.
   */
  shimmerMode?: SkeletonShimmerMode;
  /**
   * Applied to every `<Skeleton>` inside this card.
   * In `'isolated'` mode this sets the card's animation phase offset.
   * E.g. `'200ms'` for the third card in a staggered grid.
   */
  animationDelay?: string;
}

/**
 * Placeholder that mirrors the equipment / spare-part card layout:
 * media, title, description lines, then price + action row.
 *
 * ### Staggered grid example
 * ```tsx
 * <div className="grid grid-cols-3 gap-6">
 *   {Array.from({ length: 6 }).map((_, i) => (
 *     <SkeletonCard
 *       key={i}
 *       shimmerMode="isolated"
 *       animationDelay={`${i * 150}ms`}
 *     />
 *   ))}
 * </div>
 * ```
 */
export function SkeletonCard({
  tone,
  lines = 2,
  className,
  shimmerMode,
  animationDelay,
}: SkeletonCardProps) {
  // In isolated mode, sub-elements within the card stagger relative to the
  // card's own base delay so the internal shimmer cascade stays coherent.
  const baseDelayMs = animationDelay
    ? parseFloat(animationDelay) *
      (animationDelay.endsWith("ms") ? 1 : 1000)
    : 0;

  const delay = (offsetMs: number) =>
    shimmerMode === "isolated"
      ? `${baseDelayMs + offsetMs}ms`
      : undefined;

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm",
        className,
      )}
    >
      {/* Media placeholder */}
      <Skeleton
        tone={tone}
        className="h-40 w-full rounded-xl"
        shimmerMode={shimmerMode}
        animationDelay={delay(0)}
      />

      {/* Title + body lines */}
      <div className="flex flex-col gap-3">
        <Skeleton
          tone={tone}
          shape="text"
          className="h-5"
          width="70%"
          shimmerMode={shimmerMode}
          animationDelay={delay(60)}
        />
        <SkeletonText
          tone={tone}
          lines={lines}
          shimmerMode={shimmerMode}
          animationDelay={delay(120)}
          lineDelayStepMs={60}
        />
      </div>

      {/* Price + action row */}
      <footer className="flex items-center justify-between gap-3">
        <Skeleton
          tone={tone}
          shape="text"
          className="h-5"
          width="35%"
          shimmerMode={shimmerMode}
          animationDelay={delay(200)}
        />
        <Skeleton
          tone={tone}
          shape="pill"
          className="h-9"
          width="7rem"
          shimmerMode={shimmerMode}
          animationDelay={delay(240)}
        />
      </footer>
    </article>
  );
}

export default SkeletonCard;
