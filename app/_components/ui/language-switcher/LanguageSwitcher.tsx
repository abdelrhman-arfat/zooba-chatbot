"use client";

import React, { useId, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckIcon,
  ChevronDownIcon,
  GlobeIcon,
  LoaderCircleIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "@/app/i18n/navigation";
import { setLocale } from "@/app/actions/locale.actions";
import { Locale, locales } from "@/app/constants/locale";
import { SafeImage } from "@/app/_components/ui/images/SafeImage";
import { cn } from "@/lib/utils";

/* ─── Languages ─────────────────────────────────────────────────────────────── */

const LANGUAGES: Record<Locale, { name: string; flag: string }> = {
  [Locale.AR]: {
    name: "العربية",
    flag: "https://flagcdn.com/w80/sa.png", // 🇸🇦 Saudi flag for Arabic
  },
  [Locale.EN]: {
    name: "English",
    flag: "https://flagcdn.com/w80/us.png", // 🇺🇸 USA flag for English
  },
};

const COUNTRY_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

import type { LanguageSwitcherProps } from "@/types/ui";
import Image from "next/image";
export type { LanguageSwitcherProps };

export function LanguageSwitcher({
  className,
  open: controlledOpen,
  onOpenChange,
}: LanguageSwitcherProps) {
  const t = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const panelId = useId();
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const setOpen = (next: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  };

  const current = LANGUAGES[locale] ?? LANGUAGES[Locale.EN];

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  const change = (next: Locale) => {
    setOpen(false);
    if (next === locale || isPending) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  };

  return (
    <div
      className={cn("relative inline-block", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Trigger Button - consistent pill styling without white bg or shadow pop */}
      <button
        type="button"
        aria-label={t("changeLanguage")}
        aria-expanded={isOpen}
        aria-controls={panelId}
        disabled={isPending}
        onClick={() => setOpen(!isOpen)}
        className={cn(
          "relative z-50 flex h-10 cursor-pointer items-center gap-2 rounded-3xl px-3 transition-colors duration-200 outline-none select-none disabled:opacity-60 bg-neutral-200/70 hover:bg-neutral-200",
        )}
      >
        <Image
          src={current.flag}
          alt=""
          aria-hidden="true"
          width={40}
          height={30}
          className="w-5 h-3.5 rounded-[3px] object-cover shrink-0"
        />
        {isPending ? (
          <LoaderCircleIcon
            size={14}
            className="animate-spin text-neutral-500 shrink-0"
          />
        ) : (
          <ChevronDownIcon
            size={14}
            className={cn(
              "text-neutral-500 shrink-0 transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        )}
      </button>

      {/* Menu dropdown panel with same animation and rounded border as search panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute inset-e-0 top-12 z-50 min-w-44 overflow-hidden rounded-2xl border border-neutral-100 bg-white p-1.5 shadow-xl"
          >
            <div className="flex flex-col gap-1">
              {locales.map((value) => {
                const isSelected = value === locale;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => change(value)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors outline-none",
                      isSelected
                        ? "bg-neutral-100/90 text-neutral-900 font-semibold"
                        : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
                    )}
                  >
                    <Image
                      src={LANGUAGES[value].flag}
                      alt={`${COUNTRY_NAMES.of(value.toUpperCase())} flag`}
                      width={40}
                      height={30}
                      className="w-6 h-4.5 rounded-[3px] object-cover shrink-0"
                    />

                    <span
                      dir={value === Locale.AR ? "rtl" : "ltr"}
                      className="flex-1 text-sm font-medium"
                    >
                      {LANGUAGES[value].name}
                    </span>

                    {isSelected && (
                      <CheckIcon
                        size={16}
                        className="text-neutral-800 shrink-0 ms-2"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default LanguageSwitcher;
