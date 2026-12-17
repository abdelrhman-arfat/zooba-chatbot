import { defineRouting } from "next-intl/routing";
import {
  defaultLocale,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  locales,
} from "../constants/locale";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Cookie-driven locale — no /en or /ar in the URL
  localePrefix: "never",
  localeCookie: {
    name: LOCALE_COOKIE_NAME,
    maxAge: LOCALE_COOKIE_MAX_AGE,
    path: "/",
  },
});
