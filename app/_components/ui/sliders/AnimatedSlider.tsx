"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

import type { AnimatedSliderProps } from "@/types/ui";
export type { AnimatedSliderProps };


export function AnimatedSlider<T>({
  items,
  renderItem,
  visibleItems = 1,
  gap = 50,
  autoplay = false,
  interval = 4000,
  showArrows = false,
  className = "",
}: AnimatedSliderProps<T>) {
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion();

  const pageSize = Math.max(1, Math.floor(visibleItems));
  const pages: T[][] = [];

  for (let i = 0; i < items.length; i += pageSize) {
    pages.push(items.slice(i, i + pageSize));
  }

  const pageCount = pages.length;

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount - 1));
  }, [pageCount]);

  useEffect(() => {
    if (!autoplay || pageCount < 2) return;

    const timer = setInterval(() => {
      setDirection(1);
      setPage((current) => (current + 1) % pageCount);
    }, interval);

    return () => clearInterval(timer);
  }, [autoplay, interval, pageCount]);

  if (items.length === 0) return null;

  const goTo = (nextPage: number) => {
    setDirection(nextPage >= page ? 1 : -1);
    setPage(nextPage);
  };

  const trackWidth = pageCount * 100;
  const pageWidth = 100 / pageCount;

  return (
    <section className={`w-full ${className}`} aria-roledescription="carousel">
      {/* Viewport */}
      <div className="w-full overflow-hidden">
        <motion.div
          className="flex items-start"
          style={{ width: `${trackWidth}%` }}
          animate={{
            x: `-${page * pageWidth}%`,
          }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  type: "spring",
                  stiffness: 180,
                  damping: 26,
                  mass: 0.9,
                }
          }
        >
          {pages.map((pageItems, pageIndex) => (
            <div
              key={pageIndex}
              className="min-w-0"
              style={{
                flex: `0 0 ${pageWidth}%`,
              }}
            >
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${pageSize}, minmax(0, 1fr))`,
                  gap: `${gap}px`,
                }}
              >
                {pageItems.map((item, itemIndex) => {
                  const itemPosition = pageIndex * pageSize + itemIndex;

                  return (
                    <div key={itemPosition} className="min-w-0">
                      {renderItem(item, itemPosition)}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Animated controls */}
      {pageCount > 1 && (
        <div className="mt-5 flex items-center justify-center gap-5">
          {showArrows && (
            <button
              type="button"
              onClick={() => goTo((page - 1 + pageCount) % pageCount)}
              aria-label="Previous slide"
              className="grid size-9 place-items-center rounded-full border
              border-black/10 transition hover:bg-black/5
              dark:border-white/15 dark:hover:bg-white/10"
            >
              ←
            </button>
          )}

          <div className="flex items-center gap-1.5">
            {pages.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={page === index ? "true" : undefined}
                className="flex h-6 items-center justify-center px-0.5"
              >
                <motion.span
                  className="block h-2 rounded-full bg-current"
                  animate={{
                    width: page === index ? 28 : 7,
                    opacity: page === index ? 1 : 0.3,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 25,
                  }}
                />
              </button>
            ))}
          </div>

          {showArrows && (
            <button
              type="button"
              onClick={() => goTo((page + 1) % pageCount)}
              aria-label="Next slide"
              className="grid size-9 place-items-center rounded-full border
              border-black/10 transition hover:bg-black/5
              dark:border-white/15 dark:hover:bg-white/10"
            >
              →
            </button>
          )}
        </div>
      )}
    </section>
  );
}
