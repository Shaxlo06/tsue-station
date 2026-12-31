import { modernIfUzbek } from "@/lib/i18n/uzbek";
import { tr, type TFunction } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";
import type { FieldDef } from "./resources";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils";

/** Render a resource cell value for admin tables. */
export function displayValue(field: FieldDef | undefined, value: unknown, t: TFunction, locale: Locale): string {
  if (value == null || value === "") return "—";
  if (!field) return typeof value === "object" ? JSON.stringify(value).slice(0, 60) : String(value);
  switch (field.type) {
    case "i18n":
    case "i18n-textarea":
      return tr(value as Record<string, string>, locale) || "—";
    case "boolean":
      return value ? t("common.yes") : t("common.no");
    case "date":
      return formatDate(String(value), locale);
    case "datetime":
      return formatDateTime(String(value), locale);
    case "select":
      return field.optionsPrefix && t.has(`${field.optionsPrefix}.${value}`) ? t(`${field.optionsPrefix}.${value}`) : String(value);
    case "tags":
      return Array.isArray(value) ? modernIfUzbek(value.join(", ")) : String(value);
    case "number":
      return formatNumber(Number(value), locale);
    default:
      return String(value).slice(0, 80);
  }
}
