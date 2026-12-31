import { describe, expect, it } from "vitest";
import { localizedField } from "@/lib/i18n/config";
import { getMessages, tr } from "@/lib/i18n/messages";
import { modernIfUzbek, modernUzbek, spellings } from "@/lib/i18n/uzbek";
import { slugify } from "@/lib/utils";

describe("Uzbek alphabet", () => {
  it("writes the letters in every way they are typed", () => {
    expect(modernUzbek("Oʻzbekiston, O'zbekiston, O‘ZBEKISTON, g‘oya, G'oya, to’g’ri")).toBe("Ōzbekiston, Ōzbekiston, ŌZBEKISTON, ḡoya, Ḡoya, tōḡri");
    expect(modernUzbek("Toshkent SHAHRI, Chorsu, ochish, CHIQISH")).toBe("Toşkent ŞAHRI, Çorsu, oçiş, ÇIQIŞ");
    expect(modernUzbek("Startaplarni ko‘rish. STARTAP, startapingiz")).toBe("Startuplarni kōriş. STARTUP, startupingiz");
    expect(modernUzbek("e’lon, ma’lumot, Is’hoq")).toBe("e’lon, ma’lumot, Is’hoq");
  });
  it("leaves addresses, markup, placeholders and foreign names alone", () => {
    for (const s of ["https://tsue.uz/startap/sharh", "chat@yoshlar.uz", "@startap_chat", "it-shahar.uz", "{chiqish}", '<a class="sh">', "Yoshlar Ventures", "FinTech", "Pitch", "challenge", "Workshop"]) expect(modernUzbek(s), s).toBe(s);
    expect(modernUzbek("Pitchlash va FinTech yechimlari")).toBe("Pitchlaş va FinTech yeçimlari");
  });
  it("changes nothing the second time", () => {
    const once = modernUzbek("Startapga g‘oya bo‘lish uchun"); expect(modernUzbek(once)).toBe(once);
  });
  it("respells stored Uzbek only", () => {
    expect(tr({ uz: "Startap tanlovi", en: "Shared challenge" }, "uz")).toBe("Startup tanlovi");
    expect(tr({ uz: "Startap tanlovi" }, "en")).toBe("Startup tanlovi");
    expect(tr({ uz: "Boshqa", en: "Fresh choice" }, "en")).toBe("Fresh choice");
    expect(modernIfUzbek("A fresh approach to teaching")).toBe("A fresh approach to teaching");
    expect(modernIfUzbek("Talabalar uchun ish topish ilovasi")).toBe("Talabalar uçun iş topiş ilovasi");
  });
  it("saves new Uzbek texts in the alphabet, other languages as typed", () => {
    const form = new FormData(); form.set("title.uz", "Yangi startap ko'rgazmasi"); form.set("title.en", "O'Reilly show");
    expect(localizedField(form, "title")).toMatchObject({ uz: "Yangi startup kōrgazmasi", en: "O'Reilly show" });
    expect(slugify("Şahar çempionati ḡoyasi")).toBe("shahar-chempionati-goyasi");
  });
  it("finds records of both spellings", () => {
    expect(spellings("Toşkent")).toContain("Toshkent"); expect(spellings("Toshkent")).toContain("Toşkent"); expect(spellings("ōquv startup")).toContain("o_quv startap");
  });
  it("has the headline and no startap in any language", () => {
    const { home } = getMessages("uz"); expect(`${home.heroTitle1} ${home.heroTitle2}`.toUpperCase()).toBe("ḠOYADAN STARTUP SARI");
    for (const l of ["uz", "kaa", "en"] as const) expect(JSON.stringify(getMessages(l))).not.toMatch(/[Ss]tartap|STARTAP/);
  });
});
