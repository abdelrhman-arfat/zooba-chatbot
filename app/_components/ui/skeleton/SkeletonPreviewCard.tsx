import type { SkeletonShimmerMode, SkeletonTone } from "@/app/types/ui/skeleton.props";
import { Skeleton } from "@/app/_components/ui/skeleton/Skeleton";
import { cn } from "@/lib/utils";

interface SkeletonPreviewCardProps {
  tone?: SkeletonTone;
  className?: string;
  hasSpecs?: boolean;
  /**
   * `'shared'` (default) — viewport-locked wave.
   * `'isolated'` — self-contained wave; each preview card animates on its own.
   */
  shimmerMode?: SkeletonShimmerMode;
  /**
   * Base animation-delay for the card in isolated mode.
   * Internal elements cascade from this offset.
   */
  animationDelay?: string;
}

/**
 * Ultra-premium skeleton preview card designed for rich equipment & spare parts preview.
 * Features realistic layout geometry, image shimmer, badge pills, specifications grid, and action CTA.
 */
export function SkeletonPreviewCard({
  tone = "neutral",
  className,
  hasSpecs = true,
  shimmerMode,
  animationDelay,
}: SkeletonPreviewCardProps) {
  const baseMs = animationDelay
    ? parseFloat(animationDelay) * (animationDelay.endsWith("ms") ? 1 : 1000)
    : 0;

  const delay = (offsetMs: number): string | undefined =>
    shimmerMode === "isolated" ? `${baseMs + offsetMs}ms` : undefined;

  return (
    <article
      aria-hidden="true"
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl bg-muted/40 p-4",
        "before:pointer-events-none before:absolute before:inset-0 before:bg-linear-to-b before:from-foreground/5 before:via-transparent before:to-transparent",
        className,
      )}
    >
      {/* Media area with top status badge */}
      <div className="relative mb-3.5 h-44 w-full overflow-hidden rounded-xl bg-muted/40">
        <Skeleton
          tone={tone}
          className="h-full w-full rounded-xl"
          shimmerMode={shimmerMode}
          animationDelay={delay(0)}
        />
        <div className="absolute top-2.5 inset-s-2.5 flex items-center gap-1.5">
          <Skeleton
            tone={tone}
            shape="pill"
            className="h-6 w-20"
            shimmerMode={shimmerMode}
            animationDelay={delay(40)}
          />
        </div>
        <div className="absolute top-2.5 inset-e-2.5">
          <Skeleton
            tone={tone}
            shape="circle"
            className="size-6"
            shimmerMode={shimmerMode}
            animationDelay={delay(60)}
          />
        </div>
      </div>

      {/* Header section: title & subtitle */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Skeleton
            tone={tone}
            shape="text"
            className="h-5 w-3/4"
            shimmerMode={shimmerMode}
            animationDelay={delay(80)}
          />
          <Skeleton
            tone={tone}
            shape="pill"
            className="h-5 w-16"
            shimmerMode={shimmerMode}
            animationDelay={delay(100)}
          />
        </div>
        <Skeleton
          tone={tone}
          shape="text"
          className="h-3.5 w-1/2"
          shimmerMode={shimmerMode}
          animationDelay={delay(120)}
        />
      </div>

      {/* Specs grid */}
      {hasSpecs && (
        <div className="my-3.5 grid grid-cols-3 gap-2 rounded-xl border border-border/50 bg-muted/30 p-2.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex flex-col items-center gap-1.5 text-center">
              <Skeleton
                tone={tone}
                shape="circle"
                className="size-5"
                shimmerMode={shimmerMode}
                animationDelay={delay(140 + index * 40)}
              />
              <Skeleton
                tone={tone}
                shape="text"
                className="h-3 w-4/5"
                shimmerMode={shimmerMode}
                animationDelay={delay(160 + index * 40)}
              />
              <Skeleton
                tone={tone}
                shape="text"
                className="h-2.5 w-3/5"
                shimmerMode={shimmerMode}
                animationDelay={delay(180 + index * 40)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Footer section: Price and Action Button */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2 border-t border-border/40">
        <div className="flex flex-col gap-1">
          <Skeleton
            tone={tone}
            shape="text"
            className="h-3 w-16"
            shimmerMode={shimmerMode}
            animationDelay={delay(260)}
          />
          <Skeleton
            tone={tone}
            shape="text"
            className="h-5 w-24"
            shimmerMode={shimmerMode}
            animationDelay={delay(280)}
          />
        </div>
        <Skeleton
          tone={tone}
          shape="pill"
          className="h-9 w-28"
          shimmerMode={shimmerMode}
          animationDelay={delay(300)}
        />
      </div>
    </article>
  );
}

export default SkeletonPreviewCard;
