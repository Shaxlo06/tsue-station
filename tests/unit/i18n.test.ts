import { describe, expect, it } from "vitest";
import uz from "@/messages/uz.json";
import en from "@/messages/en.json";
import { createT, getMessages, tr } from "@/lib/i18n/messages";
import { PRIVACY, TERMS } from "@/lib/legal";
import { formatDate, formatDateTime } from "@/lib/utils";
import { alternateLanguages, localePath, locales, stripLocale } from "@/lib/i18n/config";

type Obj = Record<string, unknown>;
const shape = (o: Obj, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? shape(v as Obj, `${p}${k}.`) : [`${p}${k}${Array.isArray(v) ? `[${v.length}]` : ""}`]));

describe("i18n", () => {
  it("all eight languages have identical key structure (including list lengths)", () => {
    const base = shape(uz).sort();
    expect(locales).toHaveLength(8);
    for (const l of locales) expect(shape(getMessages(l)).sort(), l).toEqual(base);
  });

  it("has no empty translations", () => {
    for (const [name, m] of locales.map((l) => [l, getMessages(l)] as const)) {
      const empty = shape(m).filter((k) => {
        const v = k.split(".").reduce<unknown>((o, part) => (o as Obj)?.[part.replace(/\[\d+\]$/, "")], m);
        return typeof v === "string" && !v.trim();
      });
      expect(empty, name).toEqual([]);
    }
  });

  it("interpolates variables and falls back to Uzbek, then to the key", () => {
    const t = createT({ ...en, dashboard: { ...en.dashboard, welcome: undefined } } as never, uz);
    expect(t("dashboard.welcome", { name: "Ali" })).toBe("Xush kelibsiz, Ali");
    expect(t("does.not.exist")).toBe("does.not.exist");
  });

  it("keeps Uzbek unprefixed and prefixes en/ru", () => {
    expect(localePath("uz", "/startups")).toBe("/startups");
    expect(localePath("en", "/startups")).toBe("/en/startups");
    expect(localePath("ru", "/")).toBe("/ru");
    expect(stripLocale("/ru/news/x")).toBe("/news/x");
    expect(localePath("zh-Hans", "/news")).toBe("/zh-Hans/news");
    expect(stripLocale("/zh-Hans")).toBe("/");
    expect(alternateLanguages("/news")).toMatchObject({ "uz-Latn": "/news", kk: "/kk/news", "kaa-Latn": "/kaa/news", "x-default": "/news" });
  });

  it("shows content without a translation in the closest language", () => {
    expect(tr({ uz: "Salom", ru: "Привет" }, "kk")).toBe("Привет");
    expect(tr({ uz: "Salom", ru: "Привет" }, "kaa")).toBe("Salom");
    expect(tr({ uz: "Salom", en: "Hello" }, "zh-Hans")).toBe("Hello");
    expect(tr({ uz: "Salom", kk: "Сәлем" }, "kk")).toBe("Сәлем");
  });

  it("writes dates in every language", () => {
    const at = "2026-03-05T09:05:00Z";
    expect(formatDate(at, "uz")).toBe("5 mart 2026");
    expect(formatDate(at, "kk")).toBe("5 наурыз 2026");
    expect(formatDate(at, "tg")).toBe("5 марти 2026");
    expect(formatDateTime(at, "kaa")).toBe("5 mar 2026, 14:05");
    expect(formatDate(at, "zh-Hans")).toBe("2026年3月5日");
  });

  it("has the legal texts in every language", () => {
    for (const l of locales) {
      expect(PRIVACY[l].sections, l).toHaveLength(PRIVACY.uz.sections.length);
      expect(TERMS[l].sections, l).toHaveLength(TERMS.uz.sections.length);
    }
  });

  it("contains the official slogans", () => {
    expect(uz.meta.slogan).toBe("G‘oyadan startap sari.");
    expect(en.meta.slogan).toBe("Where Ideas Become Reality.");
  });
});
