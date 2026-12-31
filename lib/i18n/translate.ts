import type uz from "@/messages/uz.json";
import { fallbackLocales, type Locale } from "./config";
import { modernIfUzbek, modernUzbek, startup } from "./uzbek";

/**
 * Translation helpers without any dictionary in them, so the browser only ever receives the language it shows.
 * Server code imports from "./messages" instead.
 */
export type Messages = typeof uz;

type Vars = Record<string, string | number>;

function lookup(messages: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[part] : undefined), messages);
}

export type TFunction = ((key: string, vars?: Vars) => string) & { list: (key: string) => string[]; has: (key: string) => boolean };

/** Create a translator. Falls back to the second dictionary, then to the key itself (never throws). */
export function createT(messages: Messages, fallback?: Messages): TFunction {
  const t = ((key: string, vars?: Vars) => {
    let value = lookup(messages, key);
    if (typeof value !== "string") value = lookup(fallback, key);
    if (typeof value !== "string") return key;
    return vars ? value.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : value;
  }) as TFunction;
  t.list = (key: string) => {
    const value = lookup(messages, key) ?? lookup(fallback, key);
    return Array.isArray(value) ? (value as string[]) : [];
  };
  t.has = (key: string) => typeof lookup(messages, key) === "string";
  return t;
}

/** Multilingual CMS value, one key per locale. A language that is not filled in falls back (see
 * fallbackLocales). Uzbek is shown in the alphabet of the site whichever way it was stored (see uzbek.ts). */
export type I18nText = Partial<Record<Locale, string>> | null | undefined;
export function tr(value: I18nText | string, locale: Locale): string {
  if (!value) return "";
  if (typeof value === "string") return modernIfUzbek(value);
  for (const l of [locale, ...fallbackLocales[locale]]) {
    const text = value[l]?.trim();
    if (text) return l === "uz" ? modernUzbek(text) : l === "kaa" ? startup(text) : text;
  }
  return "";
}
