"use client";

import { useTranslations } from "next-intl";
import { AnimatePresence, m } from "motion/react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import type { ItemPreviewCardProps, MenuItemBase } from "@/app/types/ui/infinite-menu.types";
import { SkeletonPreviewCard } from "@/app/_components/ui/skeleton/SkeletonPreviewCard";
import { cn } from "@/lib/utils";

function formatHalalatToSar(halalat?: number): string {
  if (halalat === undefined || halalat === null) return "0.00";
  return (halalat / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getSpecIcon(key: string) {
  const lower = key.toLowerCase();
  if (lower.includes("weight") || lower.includes("ton")) return Layers;
  if (lower.includes("power") || lower.includes("hp")) return Zap;
  if (lower.includes("year") || lower.includes("date")) return Calendar;
  if (lower.includes("location") || lower.includes("city")) return MapPin;
  if (lower.includes("hours") || lower.includes("duration")) return Clock;
  return Wrench;
}

export function ItemPreviewCard<T extends MenuItemBase = MenuItemBase>({
  item,
  isLoading = false,
  tone = "neutral",
  onBookNow,
  className,
  getItemTitle,
  getItemSubtitle,
  getItemImage,
  getItemBadge,
  getItemPrice,
  getItemSpecs,
}: ItemPreviewCardProps<T>) {
  const t = useTranslations("menu");

  if (isLoading || !item) {
    return <SkeletonPreviewCard tone={tone} className={className} />;
  }

  const title = getItemTitle ? getItemTitle(item) : item.title;
  const subtitle = getItemSubtitle ? getItemSubtitle(item) : item.subtitle;
  const image = getItemImage ? getItemImage(item) : item.image;
  const badge = getItemBadge ? getItemBadge(item) : item.badge;
  const price = getItemPrice ? getItemPrice(item) : item.priceHalalat;
  const specs = getItemSpecs ? getItemSpecs(item) : item.specs;
  const status = item.status || "available";

  const isAvailable = status === "available";

  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl bg-muted/40 p-4",
        className,
      )}
    >
      <AnimatePresence mode="wait">
        <m.div
          key={String(item.id)}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex h-full flex-col"
        >
          {/* Media Banner */}
          <div className="relative mb-3.5 h-44 w-full overflow-hidden rounded-xl bg-linear-to-br from-foreground/8 via-foreground/4 to-transparent">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={title}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-linear-to-tr from-foreground/10 via-foreground/5 to-transparent">
                <Wrench className="size-12 text-muted-foreground" />
              </div>
            )}

            {/* Badges Overlay */}
            <div className="absolute top-2.5 inset-s-2.5 flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md shadow-xs",
                  isAvailable
                    ? "bg-emerald-500/90 text-white dark:bg-emerald-600/90"
                    : "bg-amber-500/90 text-white dark:bg-amber-600/90",
                )}
              >
                <CheckCircle2 className="size-3" />
                {isAvailable ? t("available") : t("inService")}
              </span>
              {item.category && (
                <span className="inline-flex items-center rounded-full bg-background/80 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur-md shadow-xs">
                  {item.category}
                </span>
              )}
            </div>

            {badge && (
              <div className="absolute top-2.5 inset-e-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground shadow-sm">
                  <Sparkles className="size-3" />
                  {badge}
                </span>
              </div>
            )}
          </div>

          {/* Title & Category */}
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-semibold text-foreground tracking-tight line-clamp-1">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-muted-foreground line-clamp-1">
                {subtitle}
              </p>
            )}
          </div>

          {/* Specifications Grid */}
          {specs && Object.keys(specs).length > 0 && (
            <div className="my-3.5 grid grid-cols-3 gap-2 rounded-xl border border-border/60 bg-muted/40 p-2.5">
              {Object.entries(specs)
                .slice(0, 3)
                .map(([key, val]) => {
                  const Icon = getSpecIcon(key);
                  return (
                    <div
                      key={key}
                      className="flex flex-col items-center justify-center text-center gap-1"
                    >
                      <div className="flex size-7 items-center justify-center rounded-lg bg-background/80 text-muted-foreground shadow-xs">
                        <Icon className="size-3.5 text-foreground" />
                      </div>
                      <span className="text-[10px] uppercase font-medium tracking-wider text-muted-foreground line-clamp-1">
                        {key}
                      </span>
                      <span className="text-xs font-semibold text-foreground line-clamp-1">
                        {String(val)}
                      </span>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Pricing & Booking Action */}
          <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-border/50">
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-muted-foreground">
                {t("dailyRate")}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-bold tracking-tight text-foreground">
                  {formatHalalatToSar(price)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {t("sar")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {onBookNow && (
                <button
                  type="button"
                  onClick={() => onBookNow(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95"
                >
                  <span>{t("bookNow")}</span>
                  <ExternalLink className="size-3" />
                </button>
              )}
            </div>
          </div>
        </m.div>
      </AnimatePresence>
    </article>
  );
}

export default ItemPreviewCard;
