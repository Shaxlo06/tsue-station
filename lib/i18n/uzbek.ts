/**
 * The Uzbek Latin alphabet of the site: ō ḡ ş ç instead of o‘ g‘ sh ch, and always "startup". The dictionary is written in
 * it; texts from the database are respelled when they are shown (tr) and when an administrator saves them (localizedField),
 * so records written in the old spelling stay as they are.
 */

/** Names that keep their own spelling. Add official brands with sh, ch, o‘ or g‘ here. */
const NAMES = ["Yoshlar Ventures", "yoshlarventures", "Qaraqalpaqsha"];
/** Foreign words whose sh and ch are not Uzbek letters. Only the stem is kept, an Uzbek ending after it is respelled. */
const FOREIGN = "(?:[\\w-]*tech|pitch|challenge|coach|launch|workshop|research|blockchain|dashboard|benchmark|matching|branch|chat(?!na|o)|cache|cashback|cashflow|flash|showcase|shopify|machine|school|(?:smart)?watch|touch|search|whatsapp|crash|refresh|crunch)";
const KEEP = new RegExp(
  ["<[^>]*>", "\\{\\w+\\}", "\\b(?:https?:\\/\\/|www\\.)\\S+", "[\\w.+-]+@[\\w-]+\\.[\\w.-]+", "@\\w+", "\\b(?:[\\w-]+\\.)+(?:uz|com|org|net|io|app|dev|ru|edu|gov|me|ai|co)\\b(?:\\/\\S*)?", ...NAMES, `\\b${FOREIGN}`].join("|"),
  "gi",
);
const LETTERS: [RegExp, string][] = [
  [/O[‘ʻʼ’'`´](?!\s|$)/g, "Ō"], [/o[‘ʻ`´]|o[ʼ’'](?=\p{L})/gu, "ō"], [/G[‘ʻʼ’'`´](?!\s|$)/g, "Ḡ"], [/g[‘ʻ`´]|g[ʼ’'](?=\p{L})/gu, "ḡ"],
  [/S[Hh]/g, "Ş"], [/sh/g, "ş"], [/C[Hh]/g, "Ç"], [/ch/g, "ç"],
];
const STARTUP: Record<string, string> = { startap: "startup", Startap: "Startup", STARTAP: "STARTUP" };

/** The international spelling, for every language written in Latin letters. */
export const startup = (text: string) => text.replace(/[Ss]tartap|STARTAP/g, (w) => STARTUP[w]);

const respell = (text: string) => LETTERS.reduce((s, [from, to]) => s.replace(from, to), startup(text));

/** Respells a text that is known to be Uzbek. Applying it twice changes nothing. */
export function modernUzbek(text: string): string {
  let out = "", at = 0;
  for (const m of text.matchAll(KEEP)) { out += respell(text.slice(at, m.index)) + m[0]; at = m.index + m[0].length; }
  return out + respell(text.slice(at));
}

const UZBEK = /[og][‘ʻ]\p{L}|\b(?:va|uchun|bilan|bu|yoki|orqali|hamda|bo[’'`]yicha|qiluvchi|beruvchi|yordamida|loyiha\w*|talaba\w*|toshkent\w*|shahri|viloyati|ko[’'`]chasi|kafedrasi|fakulteti|universiteti|tizimi|ilovasi|platformasi|dasturi|xizmati|yechim\w*|tashkilot\w*|asoschi\w*|tekshir\w*|boshqar\w*|berish|yaratish|ishlab|xodim\w*|o[’'`]qituvchi\w*|\w{2,}(?:lari|larni|larini|larning|larga|larda|lashtirish|uvchi|uvchisi|chilik|chiligi)|startap\w*)\b/iu;
/** For texts stored without a language (what applicants wrote): respelled only when they are recognisably Uzbek. */
export const modernIfUzbek = (text: string) => (UZBEK.test(text) ? modernUzbek(text) : text);

/** The same word in the old and in the new spelling, for searching records of either kind. "_" stands for any apostrophe. */
export function spellings(query: string): string[] {
  const old = query.replace(/startup/gi, "startap").replace(/[ōŌ]/g, "o_").replace(/[ḡḠ]/g, "g_").replace(/[şŞ]/g, "sh").replace(/[çÇ]/g, "ch");
  return [...new Set([query, modernUzbek(query), old, old.replace(/startap/gi, "startup")])];
}
