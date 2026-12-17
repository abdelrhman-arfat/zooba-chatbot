import { useLocale } from "next-intl";

export type LocalizedValue =
  | string
  | { [locale: string]: string | undefined }
  | undefined
  | null;

/**
 * Hook to resolve localized field values based on current active locale.
 * Supports string literals or objects with locale keys like { en: "Hello", ar: "مرحبا" }.
 */
export function useLocalized() {
  const currentLocale = useLocale();

  return function tField(value: LocalizedValue): string {
    if (value === undefined || value === null) {
      return "";
    }
    if (typeof value === "string") {
      return value;
    }
    if (typeof value === "object") {
      return (
        value[currentLocale] ??
        value["en"] ??
        value["ar"] ??
        Object.values(value).find((val) => typeof val === "string" && val.length > 0) ??
        ""
      );
    }
    return String(value);
  };
}

