import "server-only";
import type { Metadata } from "next";
import { isLocale, localePath, type Locale } from "./config";
import { getT } from "./messages";

export async function resolveLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : "uz";
}

/** Page metadata with canonical + hreflang alternates. */
export function pageMeta(locale: Locale, path: string, title: string, description?: string): Metadata {
  const t = getT(locale);
  return {
    title,
    description: description || t("meta.description"),
    alternates: { canonical: localePath(locale, path), languages: { uz: localePath("uz", path), en: localePath("en", path), ru: localePath("ru", path) } },
    openGraph: { title: `${title} · TSUE STATION`, description: description || t("meta.description"), url: localePath(locale, path) },
  };
}

export type PageProps<P = object> = { params: Promise<{ locale: string } & P>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export function sp(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() ? v.trim().slice(0, 100) : undefined;
}
