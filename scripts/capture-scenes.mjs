/**
 * Takes the stills of the 3D scenes (public/scenes/*.webp) from a running site: they are shown before, and instead of,
 * WebGL. Run it again after changing components/world. A third argument takes only the scenes whose names begin with it.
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

const only = process.argv[4] ?? "";
for (const name of ["launch", "join-student", "join-researcher", "join-staff", "join-partner"].filter((n) => n.startsWith(only))) {
  const box = page.locator(`[data-scene=${name}]`);
  await box.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - (innerHeight - e.offsetHeight) / 2, behavior: "instant" }));
  await page.waitForSelector(`[data-scene=${name}][data-live]`);
  await page.waitForTimeout(name.startsWith("join") ? 5000 : 1500);
  await save(await box.locator("canvas").evaluate((c) => c.toDataURL()), name, name === "launch" ? 1200 : 760);
}
if ("story".startsWith(only)) for (let i = 0; i < 5; i++) {
  // Each stage is chosen by hand and photographed before it turns into the next
  if (!i) { await page.locator("[data-story]").evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: "instant" })); await page.waitForSelector("[data-scene=story][data-live]"); }
  await page.click(`.story-step:nth-child(${i + 1}) button`);
  await page.waitForTimeout(3700);
  await save(await page.locator("[data-scene=story] canvas").evaluate((c) => c.toDataURL()), `story-${i}`, 1600);
}
await browser.close();
