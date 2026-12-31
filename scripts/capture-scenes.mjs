/**
 * Takes the stills of the 3D scenes (public/scenes/*.webp) from a running site: they are shown before, and instead of,
 * WebGL. Run it again after changing components/world.
 *   npm i --no-save playwright-core && node scripts/capture-scenes.mjs http://localhost:3000
 * The aircraft of the hero has its own script: scripts/render-aircraft.mjs.
 * The site must have no published startups, otherwise the launch pad is not on the page.
 */
import { chromium } from "playwright-core";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3000", out = process.argv[3] ?? "public/scenes";
const browser = await chromium.launch({ channel: "msedge", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(base);
await page.waitForSelector("html[data-world]");
const save = (url, name, width) => sharp(Buffer.from(url.split(",")[1], "base64")).resize({ width }).webp({ quality: 82, alphaQuality: 90 }).toFile(`${out}/${name}.webp`);

for (const name of ["campus", "launch", "mentorship", "technology", "business", "workspace", "networking", "investment"]) {
  const box = page.locator(`[data-scene=${name}]`);
  await box.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - (innerHeight - e.offsetHeight) / 2, behavior: "instant" }));
  await page.waitForSelector(`[data-scene=${name}][data-live]`);
  await page.waitForTimeout(1500);
  await save(await box.locator("canvas").evaluate((c) => c.toDataURL()), name, name === "campus" ? 1500 : 1200);
}
for (let i = 0; i < 6; i++) {
  await page.locator("[data-journey]").evaluate((e, i) => scrollTo({ top: e.getBoundingClientRect().top + scrollY + ((e.offsetHeight - innerHeight) * i) / 5, behavior: "instant" }), i);
  await page.waitForSelector("[data-scene=journey][data-live]");
  await page.waitForTimeout(2200);
  await save(await page.locator("[data-scene=journey] canvas").evaluate((c) => c.toDataURL()), `journey-${i}`, 1300);
}
await browser.close();
