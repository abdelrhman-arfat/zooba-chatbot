"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { AnimatePresence, m } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Link } from "@/app/i18n/navigation";
import { useTranslations } from "next-intl";
import { useLocalized } from "@/app/lib/localization";
import { cn } from "@/lib/utils";
import type {
  CategoryMegaMenuProps,
  CategoryMenuProps,
  MainCategory,
  CategoryChild,
} from "@/types/ui";

/**
 * Reusable Category Mega-Menu navigation.
 * Displays a flex row of main categories with an animated underline indicator.
 * On hover, activates a blurry backdrop overlay and reveals a multi-column mega-menu
 * where child category titles are bold and grandchild categories are normal weight.
 */
export const CategoryMegaMenu: React.FC<CategoryMegaMenuProps> = ({
  categories,
  className,
  overlayClassName,
  onItemClick,
  openDelay = 600,
  closeDelay = 300,
}) => {
  const tField = useLocalized();
  const tCategories = useTranslations("categories");
  const [activeId, setActiveId] = useState<string | null>(null);
  const openTimerRef = useRef<NodeJS.Timeout | null>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCategory = categories.find((cat) => cat.id === activeId) ?? null;
  const isMenuOpen =
    activeCategory !== null && (activeCategory.children?.length ?? 0) > 0;

  const cancelOpen = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(
    (delay = closeDelay) => {
      cancelOpen();
      cancelClose();
      closeTimerRef.current = setTimeout(() => {
        setActiveId(null);
      }, delay);
    },
    [cancelOpen, cancelClose, closeDelay],
  );

  const handleMouseEnterCategory = (id: string) => {
    cancelClose();
    cancelOpen();

    if (activeId === id) return;

    // If the mega menu is ALREADY open, switch quickly (150ms) to allow responsive browsing
    // between category tabs. If closed, delay by openDelay (600ms) to prevent accidental
    // dropdown expansion when the user moves their mouse upwards across the categories bar.
    if (isMenuOpen) {
      openTimerRef.current = setTimeout(() => {
        setActiveId(id);
      }, 150);
    } else {
      openTimerRef.current = setTimeout(() => {
        setActiveId(id);
      }, openDelay);
    }
  };

  const handleMouseLeaveCategory = (id: string) => {
    // If the menu is not yet open, leaving the category tab cancels the open timer
    if (!activeId || activeId !== id) {
      cancelOpen();
    }
  };

  const handleCategoryClick = (
    e: React.MouseEvent,
    cat: MainCategory,
    hasChildren: boolean,
  ) => {
    if (hasChildren) {
      e.preventDefault();
      cancelOpen();
      cancelClose();
      if (activeId === cat.id) {
        setActiveId(null);
      } else {
        setActiveId(cat.id);
      }
    } else {
      cancelOpen();
      handleClose();
      onItemClick?.(cat);
    }
  };

  const handleClose = useCallback(() => {
    cancelOpen();
    cancelClose();
    setActiveId(null);
  }, [cancelOpen, cancelClose]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleClose]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseEnter={cancelClose}
      onMouseLeave={() => scheduleClose()}
      className={cn("relative w-full", className)}
    >
      {/* Blurry Background Overlay (similar to search blur overlay) */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={cn(
          "fixed inset-0 z-20 bg-neutral-900/30 backdrop-blur-sm transition-opacity duration-300",
          isMenuOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
          overlayClassName,
        )}
      />

      {/* Categories Bar */}
      <nav
        aria-label="Categories Navigation"
        className="relative z-30 bg-white border-y border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
      >
        <div className="main-layout mx-auto flex items-center justify-between overflow-x-auto no-scrollbar scroll-smooth py-0">
          <ul className="flex items-center gap-1 sm:gap-2 md:gap-4 lg:gap-7 w-full justify-between">
            {categories.map((cat) => {
              const catName = String(tField(cat.name));
              const badgeText = cat.badge ? String(tField(cat.badge)) : null;
              const isActive = activeId === cat.id;
              const hasChildren = (cat.children?.length ?? 0) > 0;
              const isOffers = cat.id === "offers";

              return (
                <li
                  key={cat.id}
                  className="relative shrink-0"
                  onMouseEnter={() => handleMouseEnterCategory(cat.id)}
                  onMouseLeave={() => handleMouseLeaveCategory(cat.id)}
                >
                  <Link
                    href={cat.href || "#"}
                    onClick={(e) => handleCategoryClick(e, cat, hasChildren)}
                    onFocus={() => handleMouseEnterCategory(cat.id)}
                    onBlur={() => {
                      if (!activeId) cancelOpen();
                    }}
                    className={cn(
                      "group relative inline-flex items-center gap-1 py-3 px-2 sm:px-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap outline-none",
                      isActive
                        ? "text-neutral-950 font-semibold"
                        : "text-neutral-700 hover:text-neutral-950",
                    )}
                    aria-expanded={isActive}
                    aria-haspopup={hasChildren ? "true" : undefined}
                  >
                    <span>{catName}</span>

                    {badgeText && !isOffers && (
                      <span className="inline-flex items-center rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 border border-rose-200">
                        {badgeText}
                      </span>
                    )}

                    {hasChildren && !isOffers && (
                      <ChevronDown
                        className={cn(
                          "size-3.5 text-neutral-400 transition-transform duration-200 group-hover:text-neutral-700",
                          isActive && "rotate-180 text-neutral-900",
                        )}
                      />
                    )}

                    {/* Active Underline Indicator */}
                    {isActive && (
                      <m.span
                        layoutId="categories-nav-indicator"
                        className="absolute bottom-0 inset-x-0 h-0.5 bg-neutral-900 rounded-full"
                        transition={{ duration: 0.18, ease: "easeOut" }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Mega Menu Dropdown Panel */}
      <AnimatePresence>
        {isMenuOpen && activeCategory && (
          <m.div
            key={activeCategory.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onMouseEnter={cancelClose}
            onMouseLeave={() => scheduleClose()}
            className="absolute top-full inset-x-0 z-30 bg-white border-b border-neutral-200 shadow-xl overflow-hidden"
            role="region"
            aria-label={`${String(tField(activeCategory.name))} subcategories`}
          >
            <div className="main-layout mx-auto py-7 px-4 sm:px-6">
              {/* Category Header with quick View All */}
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-neutral-900">
                    {String(tField(activeCategory.name))}
                  </span>
                  {activeCategory.badge && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600 border border-rose-200">
                      {String(tField(activeCategory.badge))}
                    </span>
                  )}
                </div>

                <Link
                  href={activeCategory.href || "#"}
                  onClick={() => {
                    handleClose();
                    onItemClick?.(activeCategory);
                  }}
                  className="text-xs font-semibold text-neutral-600 hover:text-black underline underline-offset-4 transition-colors"
                >
                  {tCategories("viewAll")}
                </Link>
              </div>

              {/* Grid of Child Categories */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-8 gap-y-7 items-start">
                {activeCategory.children?.map((child: CategoryChild) => {
                  const childName = String(tField(child.name));

                  return (
                    <div key={child.id} className="flex flex-col gap-2 min-w-0">
                      {/* Bold Child Category Title */}
                      <Link
                        href={child.href || "#"}
                        onClick={() => {
                          handleClose();
                          onItemClick?.(child);
                        }}
                        className="text-sm font-bold text-neutral-900 hover:text-neutral-700 transition-colors truncate block"
                      >
                        {childName}
                      </Link>

                      {/* Not-bold Grandchildren Links */}
                      {child.children && child.children.length > 0 && (
                        <ul className="flex flex-col gap-1.5 mt-0.5">
                          {child.children.map((grandChild) => {
                            const grandChildName = String(
                              tField(grandChild.name),
                            );

                            return (
                              <li key={grandChild.id}>
                                <Link
                                  href={grandChild.href || "#"}
                                  onClick={() => {
                                    handleClose();
                                    onItemClick?.(grandChild);
                                  }}
                                  className="text-xs font-normal text-neutral-500 hover:text-neutral-950 transition-colors truncate block py-0.5"
                                >
                                  {grandChildName}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const CategoryMenu = CategoryMegaMenu;
export default CategoryMegaMenu;
