export enum Locale {
  EN = "en",
  AR = "ar",
}

export const locales = [Locale.EN, Locale.AR] as const;

export const defaultLocale = Locale.EN;

/** Shared cookie name for next-intl middleware/navigation and request config */
export const LOCALE_COOKIE_NAME = "locale";

export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
