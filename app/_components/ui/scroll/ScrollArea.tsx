"use client";

import React, { useRef, useState, useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, type HTMLMotionProps, type Variants } from "motion/react";

export const defaultScrollAreaContainerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.05,
    },
  },
};

export const defaultScrollAreaItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: "easeOut",
    },
  },
};
import type { ScrollAreaProps } from "@/types/ui";
export type { ScrollAreaProps };


/**
 * Reusable horizontal snap-scroll component with smooth scroll buttons
 * and touch / swipe support. Responsive on all devices without breaking card sizes.
 *
 * ### Custom flex layout example
 * ```tsx
 * <ScrollArea
 *   items={categoriesMock}
 *   trackClassName="justify-between gap-8 md:gap-0"
 *   renderItem={(category) => <CategoryCard {...category} />}
 * />
 * ```
 */
export function ScrollArea<T>({
  items,
  renderItem,
  getItemKey,
  className,
  itemClassName,
  trackClassName,
  showArrows = true,
  animate = false,
  containerVariants,
  itemVariants,
  isItemAnimated,
  viewport,
  containerMotionProps,
  itemMotionProps,
}: ScrollAreaProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    // Account for rounding errors and RTL scroll direction
    const maxScroll = scrollWidth - clientWidth;
    const absScroll = Math.abs(scrollLeft);

    setCanScrollLeft(absScroll > 5);
    setCanScrollRight(maxScroll - absScroll > 5);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [items]);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = el.clientWidth * 0.75;
    const isRtl = document.documentElement.dir === "rtl";

    let distance = direction === "left" ? -scrollAmount : scrollAmount;
    if (isRtl) {
      // In RTL, left/right direction semantics invert in modern browsers
      distance = -distance;
    }

    el.scrollBy({ left: distance, behavior: "smooth" });
  };

  const effectiveViewport = viewport ?? { once: true, amount: 0.1 };
  const effectiveContainerVariants = containerVariants ?? defaultScrollAreaContainerVariants;
  const effectiveItemVariants = itemVariants ?? defaultScrollAreaItemVariants;

  return (
    <div className={cn("relative group/scroll w-full", className)}>
      {/* Scroll Left Arrow */}
      {showArrows && canScrollLeft && (
        <button
          type="button"
          onClick={() => scroll("left")}
          aria-label="Scroll left"
          className="absolute -inset-s-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-lg border border-neutral-100 text-neutral-700 opacity-0 group-hover/scroll:opacity-100 transition-all hover:bg-neutral-50 hover:scale-105 duration-200 cursor-pointer"
        >
          <ChevronLeft size={18} className="rtl:rotate-180" />
        </button>
      )}

      {/* Horizontal Snap Container */}
      {animate ? (
        <motion.div
          ref={scrollRef}
          onScroll={checkScroll}
          initial="hidden"
          whileInView="show"
          viewport={effectiveViewport}
          variants={effectiveContainerVariants}
          className={cn(
            "flex w-full gap-4 overflow-x-auto scroll-smooth pb-3 pt-1 px-1 no-scrollbar select-none",
            trackClassName,
          )}
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
          {...containerMotionProps}
        >
          {items.map((item, index) => {
            const isAnimated = isItemAnimated ? isItemAnimated(item, index) : true;
            const key = getItemKey ? getItemKey(item, index) : index;

            if (!isAnimated) {
              return (
                <div key={key} className={cn("shrink-0", itemClassName)}>
                  {renderItem(item, index)}
                </div>
              );
            }

            return (
              <motion.div
                key={key}
                className={cn("shrink-0", itemClassName)}
                variants={effectiveItemVariants}
                {...itemMotionProps}
              >
                {renderItem(item, index)}
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className={cn(
            "flex w-full gap-4 overflow-x-auto scroll-smooth pb-3 pt-1 px-1 no-scrollbar select-none",
            trackClassName,
          )}
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {items.map((item, index) => (
            <div
              key={getItemKey ? getItemKey(item, index) : index}
              className={cn("shrink-0", itemClassName)}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      )}

      {/* Scroll Right Arrow */}
      {showArrows && canScrollRight && (
        <button
          type="button"
          onClick={() => scroll("right")}
          aria-label="Scroll right"
          className="absolute -inset-e-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-lg border border-neutral-100 text-neutral-700 opacity-0 group-hover/scroll:opacity-100 transition-all hover:bg-neutral-50 hover:scale-105 duration-200 cursor-pointer"
        >
          <ChevronRight size={18} className="rtl:rotate-180" />
        </button>
      )}
    </div>
  );
}

export default ScrollArea;
