import uz from "@/messages/uz.json";
import en from "@/messages/en.json";
import ru from "@/messages/ru.json";
import type { Locale } from "./config";

export type Messages = typeof uz;
const all: Record<Locale, Messages> = { uz, en: en as Messages, ru: ru as Messages };

export function getMessages(locale: Locale): Messages {
  return all[locale] ?? all.uz;
}

type Vars = Record<string, string | number>;

function lookup(messages: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[part] : undefined), messages);
}

export type TFunction = ((key: string, vars?: Vars) => string) & { list: (key: string) => string[]; has: (key: string) => boolean };

/** Create a translator. Falls back to Uzbek, then to the key itself (never throws). */
export function createT(messages: Messages): TFunction {
  const t = ((key: string, vars?: Vars) => {
    let value = lookup(messages, key);
    if (typeof value !== "string") value = lookup(all.uz, key);
    if (typeof value !== "string") return key;
    return vars ? value.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : value;
  }) as TFunction;
  t.list = (key: string) => {
    const value = lookup(messages, key) ?? lookup(all.uz, key);
    return Array.isArray(value) ? (value as string[]) : [];
  };
  t.has = (key: string) => typeof lookup(messages, key) === "string";
  return t;
}

export function getT(locale: Locale): TFunction {
  return createT(getMessages(locale));
}

/** Multilingual CMS value: { uz, en, ru }. Falls back to Uzbek. */
export type I18nText = Partial<Record<Locale, string>> | null | undefined;
export function tr(value: I18nText | string, locale: Locale): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[locale]?.trim() || value.uz?.trim() || value.en?.trim() || value.ru?.trim() || "";
}
