"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Locale } from "@/app/constants/locale";
import { cn } from "@/lib/utils";

/* ─── Official Saudi Riyal symbol (SAMA, 2025) ──────────────────────────────── */

/**
 * Official Saudi Riyal currency symbol released by the Saudi Central Bank
 * (SAMA) in 2025 — shared SVG so every render in the app stays identical.
 */
export const SaudiRiyalSymbol = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 1124.14 1256.39"
    width="0.895em"
    height="1em"
    fill="currentColor"
    className={cn("inline-block shrink-0", className)}
    role="img"
    aria-label="Saudi Riyal"
  >
    <path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z" />
    <path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z" />
  </svg>
);

/* ─── Currency designs ──────────────────────────────────────────────────────── */

/**
 * Custom design per currency code.
 * SAR renders the official shared symbol; the rest render a localized label.
 */
const CURRENCY_DESIGNS: Record<string, (locale: Locale) => React.ReactNode> = {
  EGP: (locale) => (locale === Locale.AR ? "ج.م" : "EGP"),
  SAR: () => <SaudiRiyalSymbol className="translate-y-[0.06em]" />,
  USD: () => "$",
  EUR: () => "€",
};

/* ─── Component ─────────────────────────────────────────────────────────────── */
import type { CurrencyProps } from "@/types/ui";
export type { CurrencyProps };


/**
 * Shared currency glyph. Renders each currency through its custom design —
 * e.g. the official SAR symbol SVG — instead of a raw code or hardcoded "$".
 *
 * ```tsx
 * <Currency code={pricing.currency} /> <span>{pricing.amount}</span>
 * ```
 */
export const Currency = ({ code, className }: CurrencyProps) => {
  const locale = useLocale() as Locale;

  const upper = (code ?? "").trim().toUpperCase();
  const design = CURRENCY_DESIGNS[upper]?.(locale);

  return (
    <span className={cn("inline-flex items-center justify-center", className)}>
      {design ?? <span aria-label={upper || "currency"}>{upper || "?"}</span>}
    </span>
  );
};

export default Currency;
