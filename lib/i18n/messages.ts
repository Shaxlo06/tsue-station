import uz from "@/messages/uz.json";
import en from "@/messages/en.json";
import ru from "@/messages/ru.json";
import zhHans from "@/messages/zh-Hans.json";
import kk from "@/messages/kk.json";
import ky from "@/messages/ky.json";
import tg from "@/messages/tg.json";
import kaa from "@/messages/kaa.json";
import type { Locale } from "./config";
import { createT, type Messages, type TFunction } from "./translate";

export { createT, tr, type I18nText, type Messages, type TFunction } from "./translate";

// Holds every dictionary: never import this file from a client component, use "./translate" there.
const all: Record<Locale, Messages> = { uz, en, ru, "zh-Hans": zhHans, kk, ky, tg, kaa };

export function getMessages(locale: Locale): Messages {
  return all[locale] ?? all.uz;
}

export function getT(locale: Locale): TFunction {
  return createT(getMessages(locale), all.uz);
}
