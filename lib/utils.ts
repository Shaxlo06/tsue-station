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
  const own = MONTHS[locale];
  if (!own || !opts.month) return new Intl.DateTimeFormat(intlLocale[locale], { timeZone: "Asia/Tashkent", hourCycle: "h23", ...opts }).format(d);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", hourCycle: "h23", ...opts, month: "numeric" }).formatToParts(d).map((p) => [p.type, p.value]));
  const month = own[opts.month === "short" ? 1 : 0].split(" ")[Number(parts.month) - 1];
  const date = [opts.day === "2-digit" ? parts.day : parts.day && Number(parts.day), month, parts.year].filter(Boolean).join(" ");
  return parts.hour ? `${date}, ${parts.hour}:${parts.minute}` : date;
}

/**
 * Month names of the languages that browsers and servers do not reliably know. Taking them from Intl would print another
 * language, or give the server and the browser different text.
 */
const MONTHS: Partial<Record<Locale, [string, string]>> = {
  uz: ["yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr", "yan fev mar apr may iyn iyl avg sen okt noy dek"],
  kk: ["қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан", "қаң ақп нау сәу мам мау шіл там қыр қаз қар жел"],
  ky: ["январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь", "янв фев мар апр май июн июл авг сен окт ноя дек"],
  tg: ["январи феврали марти апрели майи июни июли августи сентябри октябри ноябри декабри", "янв фев мар апр май июн июл авг сен окт ноя дек"],
  kaa: ["yanvar fevral mart aprel may iyun iyul avgust sentyabr oktyabr noyabr dekabr", "yan fev mar apr may iyn iyl avg sen okt noy dek"],
};

export function formatDateTime(value: string | null | undefined, locale: Locale) {
  return formatDate(value, locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatNumber(n: number | null | undefined, locale: Locale) {
  return new Intl.NumberFormat(intlLocale[locale]).format(n ?? 0);
}

const translit: Record<string, string> = { "‘": "", "’": "", "'": "", ʻ: "", ʼ: "", ş: "sh", ç: "ch" };
export function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[‘’'ʻʼşç]/g, (m) => translit[m] ?? "")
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
