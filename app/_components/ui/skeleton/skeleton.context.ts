import { createContext, useContext } from "react";
import type { SkeletonShimmerMode } from "@/app/types/ui/skeleton.props";

interface SkeletonContextValue {
  shimmerMode: SkeletonShimmerMode;
}

export const SkeletonContext = createContext<SkeletonContextValue>({
  shimmerMode: "shared",
});

/** Read the nearest SkeletonGroup's shimmerMode. */
export function useSkeletonContext() {
  return useContext(SkeletonContext);
}
