import { modernUzbek, startup } from "./uzbek";

/** The one list of site languages. Routes, hreflang, the language menu, admin fields and tests are all built from it. */
export const locales = ["uz", "en", "ru", "zh-Hans", "kk", "ky", "tg", "kaa"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "uz";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Every language is listed under its own name. */
export const localeNames: Record<Locale, string> = {
  uz: "Ōzbekça",
  en: "English",
  ru: "Русский",
  "zh-Hans": "中文（简体）",
  kk: "Қазақша",
  ky: "Кыргызча",
  tg: "Тоҷикӣ",
  kaa: "Qaraqalpaqsha",
};

/** Two or three letters for narrow places such as the tabs of the admin forms. */
export const localeCodes: Record<Locale, string> = { uz: "uz", en: "en", ru: "ru", "zh-Hans": "中文", kk: "kk", ky: "ky", tg: "tg", kaa: "kaa" };

/** Content that has no translation yet is shown in the language its readers are most likely to know, then in Uzbek. */
export const fallbackLocales: Record<Locale, Locale[]> = {
  uz: ["en", "ru"],
  en: ["uz", "ru"],
  ru: ["uz", "en"],
  "zh-Hans": ["en", "uz", "ru"],
  kk: ["ru", "uz", "en"],
  ky: ["ru", "uz", "en"],
  tg: ["ru", "uz", "en"],
  kaa: ["uz", "ru", "en"],
};

/** Value of <html lang> and hreflang. */
export const htmlLang: Record<Locale, string> = { uz: "uz-Latn", en: "en", ru: "ru", "zh-Hans": "zh-Hans", kk: "kk", ky: "ky", tg: "tg", kaa: "kaa-Latn" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Build a locale-aware path. Uzbek (default) has no prefix: /startups, /en/startups, /zh-Hans/startups. */
export function localePath(locale: Locale, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Strip a locale prefix from a pathname. */
export function stripLocale(pathname: string): string {
  const [, first, ...rest] = pathname.split("/");
  if (isLocale(first)) return `/${rest.join("/")}`.replace(/\/$/, "") || "/";
  return pathname || "/";
}

/** hreflang map of one page; x-default is the Uzbek address. */
export function alternateLanguages(path: string, base = ""): Record<string, string> {
  return Object.fromEntries([...locales.map((l) => [htmlLang[l], base + localePath(l, path)]), ["x-default", base + localePath(defaultLocale, path)]]);
}

/** Reads one multilingual value out of a form: { uz, en, … } from "name.uz", "name.en", … */
export function localizedField(form: FormData, name: string, max = 1000): Record<Locale, string> {
  return Object.fromEntries(locales.map((l) => {
    const text = String(form.get(`${name}.${l}`) ?? "").trim();
    return [l, (l === "uz" ? modernUzbek(text) : l === "kaa" ? startup(text) : text).slice(0, max)];
  })) as Record<Locale, string>;
}

export const intlLocale: Record<Locale, string> = { uz: "uz-Latn-UZ", en: "en-GB", ru: "ru-RU", "zh-Hans": "zh-CN", kk: "ru-RU", ky: "ru-RU", tg: "ru-RU", kaa: "uz-Latn-UZ" };
