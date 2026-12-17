import { describe, expect, it } from "vitest";
import uz from "@/messages/uz.json";
import en from "@/messages/en.json";
import ru from "@/messages/ru.json";
import { createT } from "@/lib/i18n/messages";
import { localePath, stripLocale } from "@/lib/i18n/config";

type Obj = Record<string, unknown>;
const shape = (o: Obj, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? shape(v as Obj, `${p}${k}.`) : [`${p}${k}${Array.isArray(v) ? `[${v.length}]` : ""}`]));

describe("i18n", () => {
  it("uz, en and ru have identical key structure (including list lengths)", () => {
    const base = shape(uz).sort();
    expect(shape(en).sort()).toEqual(base);
    expect(shape(ru).sort()).toEqual(base);
  });

  it("has no empty translations", () => {
    for (const [name, m] of Object.entries({ uz, en, ru })) {
      const empty = shape(m).filter((k) => {
        const v = k.split(".").reduce<unknown>((o, part) => (o as Obj)?.[part.replace(/\[\d+\]$/, "")], m);
        return typeof v === "string" && !v.trim();
      });
      expect(empty, name).toEqual([]);
    }
  });

  it("interpolates variables and falls back to Uzbek, then to the key", () => {
    const t = createT({ ...en, dashboard: { ...en.dashboard, welcome: undefined } } as never);
    expect(t("dashboard.welcome", { name: "Ali" })).toBe("Xush kelibsiz, Ali");
    expect(t("does.not.exist")).toBe("does.not.exist");
  });

  it("keeps Uzbek unprefixed and prefixes en/ru", () => {
    expect(localePath("uz", "/startups")).toBe("/startups");
    expect(localePath("en", "/startups")).toBe("/en/startups");
    expect(localePath("ru", "/")).toBe("/ru");
    expect(stripLocale("/ru/news/x")).toBe("/news/x");
  });

  it("contains the official slogans", () => {
    expect(uz.meta.slogan).toBe("G‘oyadan global biznesgacha.");
    expect(en.meta.slogan).toBe("From idea to global impact.");
  });
});
