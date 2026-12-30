import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { intlLocale, type Locale } from "@/lib/i18n/config";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(value: string | null | undefined, locale: Locale, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale[locale], { timeZone: "Asia/Tashkent", ...opts }).format(d);
}

export function formatDateTime(value: string | null | undefined, locale: Locale) {
  return formatDate(value, locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatNumber(n: number | null | undefined, locale: Locale) {
  return new Intl.NumberFormat(intlLocale[locale]).format(n ?? 0);
}

const translit: Record<string, string> = { "‘": "", "’": "", "'": "", ʻ: "", ʼ: "" };
export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[‘’'ʻʼ]/g, (m) => translit[m] ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9а-яё]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "item";
}

export function initials(name: string | null | undefined) {
  return (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** True when the ISO timestamp is later than now (request time). */
export function isFuture(iso: string | null | undefined) {
  return Boolean(iso) && new Date(iso as string).getTime() > Date.now();
}

/** Defence in depth for links read from the database: only http(s) URLs are ever rendered. */
export function safeExternalUrl(value: string | null | undefined): string | null {
  return value && /^https?:\/\/[^\s]+$/i.test(value) ? value : null;
}
