"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { Toaster } from "@/components/base/toast/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({
  children,
  locale = "en-US",
}: {
  children: ReactNode;
  locale?: string;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DirectionProvider locale={locale}>
        <MotionConfig reducedMotion="user">
          <LazyMotion features={domAnimation}>
            <TooltipProvider delay={0}>{children}</TooltipProvider>
          </LazyMotion>
          <Toaster position="bottom-right" />
        </MotionConfig>
      </DirectionProvider>
    </QueryClientProvider>
  );
}

export default Providers;
