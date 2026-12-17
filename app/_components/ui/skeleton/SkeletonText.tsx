import type { SkeletonTextProps } from "@/app/types/ui/skeleton.props";
import { Skeleton } from "@/app/_components/ui/skeleton/Skeleton";
import { cn } from "@/lib/utils";

/**
 * Multi-line text placeholder.
 *
 * ### Isolated shimmer cascade
 * ```tsx
 * <SkeletonText
 *   lines={3}
 *   shimmerMode="isolated"
 *   lineDelayStepMs={80}  // each line starts 80ms later
 * />
 * ```
 */
export function SkeletonText({
  lines = 3,
  lastLineWidth = "60%",
  tone,
  animated,
  shimmerMode,
  animationDelay,
  lineDelayStepMs = 80,
  className,
  ...rest
}: SkeletonTextProps) {
  return (
    <div className={cn("flex flex-col gap-2.5", className)} {...rest}>
      {Array.from({ length: lines }, (_, index) => {
        const isLast = index === lines - 1;

        // In isolated mode, stagger each line by `lineDelayStepMs`
        // on top of any caller-supplied base delay.
        let delay: string | undefined = undefined;
        if (shimmerMode === "isolated") {
          const baseMs = animationDelay
            ? parseFloat(String(animationDelay)) *
              (String(animationDelay).endsWith("ms") ? 1 : 1000)
            : 0;
          delay = `${baseMs + index * lineDelayStepMs}ms`;
        }

        return (
          <Skeleton
            key={index}
            shape="text"
            tone={tone}
            animated={animated}
            shimmerMode={shimmerMode}
            animationDelay={delay}
            width={isLast && lines > 1 ? lastLineWidth : undefined}
          />
        );
      })}
    </div>
  );
}

export default SkeletonText;
