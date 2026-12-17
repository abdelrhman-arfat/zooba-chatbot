"use server";

import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import {
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  locales,
} from "@/app/constants/locale";

export async function setLocale(locale: string): Promise<void> {
  if (!hasLocale(locales, locale)) {
    throw new Error("Unsupported locale");
  }

  const store = await cookies();

  store.set(LOCALE_COOKIE_NAME, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
