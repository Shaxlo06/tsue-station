// Lists translation keys used as string literals in t("...") calls that are missing from messages/uz.json,
// and keys whose structure differs between the languages.
import fs from "node:fs";
import path from "node:path";
import { modernUzbek } from "../lib/i18n/uzbek.ts";

const root = process.cwd();
const load = (l) => JSON.parse(fs.readFileSync(path.join(root, "messages", `${l}.json`), "utf8"));
const locales = fs.readdirSync(path.join(root, "messages")).map((f) => f.replace(".json", ""));
const flat = (o, p = "", out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flat(v, key, out);
    else out[key] = v;
  }
  return out;
};
const F = Object.fromEntries(locales.map((l) => [l, flat(load(l))]));
const has = (key) => key in F.uz || Object.keys(F.uz).some((k) => k.startsWith(key + "."));

const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git", ".demo-data"].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|mts)$/.test(e.name)) files.push(p);
  }
};
["app", "components", "lib"].forEach((d) => walk(path.join(root, d)));

// Permission names and audit action codes share the dotted format but are not translation keys.
const IGNORE = new Set(["admin.access", "notifications.send", "auth.sign_in"]);
const missing = new Map();
const re = /\bt(?:\.list|\.has)?\(\s*"([a-zA-Z0-9_.]+)"/g;
const keyLike = /"((?:admin|apply|auth|common|dashboard|pages|validation|forms|home|nav|meta|footer|notifications)\.[a-zA-Z0-9_.]+)"/g;
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  for (const r of [re, keyLike]) {
    for (const m of src.matchAll(r)) {
      const key = m[1];
      if (key.endsWith(".") || IGNORE.has(key)) continue;
      if (!has(key)) missing.set(key, path.relative(root, f));
    }
  }
}
const parity = [];
const vars = (v) => (String(v).match(/\{\w+\}/g) ?? []).sort().join();
for (const l of locales) {
  for (const k of Object.keys(F.uz)) if (!(k in F[l])) parity.push(`${l} missing ${k}`);
  for (const k of Object.keys(F.uz)) if (k in F[l] && vars(F[l][k]) !== vars(F.uz[k])) parity.push(`${l} other placeholders in ${k}`);
  for (const k of Object.keys(F[l])) if (!(k in F.uz)) parity.push(`${l} extra ${k}`);
}
// Uzbek is written in the alphabet of lib/i18n/uzbek.ts (ō ḡ ş ç, "startup"); the tutuq belgisi is U+2019 in both languages.
for (const [k, v] of Object.entries(F.uz)) if ([v].flat().some((x) => modernUzbek(x) !== x)) parity.push(`uz old spelling in ${k}`);
for (const l of locales) for (const [k, v] of Object.entries(F[l])) if (/startap/i.test(String(v))) parity.push(`${l} "startap" in ${k}`);
for (const l of ["uz", "kaa"]) for (const [k, v] of Object.entries(F[l])) if (/['`ʻʼ´]|[oOgG]’(?=[a-z])/.test(String(v))) parity.push(`${l} apostrophe in ${k}`);
console.log(`missing (${missing.size}):`);
for (const [k, f] of [...missing].sort()) console.log(`  ${k}  <- ${f}`);
console.log(`parity issues (${parity.length})`);
parity.slice(0, 40).forEach((p) => console.log("  " + p));
process.exitCode = missing.size || parity.length ? 1 : 0;
