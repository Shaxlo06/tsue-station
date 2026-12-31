/**
 * Takes the stills of the 3D scenes (public/scenes/*.webp) from a running site: they are shown before, and instead of,
 * WebGL. Run it again after changing components/world.
 *   npm i --no-save playwright-core && node scripts/capture-scenes.mjs http://localhost:3000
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

// The aircraft, cut out of its layer while it crosses the top of the hero and turned like in the logo
await page.waitForTimeout(3000);
const plane = await page.evaluate(() => new Promise((done) => {
  const layer = document.querySelector("[data-aircraft]"), copy = document.createElement("canvas"), pen = copy.getContext("2d", { willReadFrequently: true });
  const s = 4;
  copy.width = layer.width / s; copy.height = layer.height / s;
  const look = () => {
    pen.clearRect(0, 0, copy.width, copy.height);
    pen.drawImage(layer, 0, 0, copy.width, copy.height);
    const { data } = pen.getImageData(0, 0, copy.width, copy.height);
    let l = 1e9, r = 0, t = 1e9, b = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 60) { const x = ((i - 3) / 4) % copy.width, y = Math.floor((i - 3) / 4 / copy.width); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    const mid = (l + r) / 2 / copy.width;
    if (mid > 0.42 && mid < 0.58 && b < copy.height * 0.4 && b - t < (r - l) * 0.45) {
      const cut = document.createElement("canvas");
      cut.width = (r - l + 6) * s; cut.height = (b - t + 6) * s;
      cut.getContext("2d").drawImage(layer, (l - 3) * s, (t - 3) * s, cut.width, cut.height, 0, 0, cut.width, cut.height);
      done(cut.toDataURL());
    } else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}));
const turned = await sharp(Buffer.from(plane.split(",")[1], "base64")).rotate(-42, { background: "#0000" }).png().toBuffer();
await sharp(turned).trim().resize(400, 400, { fit: "contain", background: "#0000" }).webp({ quality: 88 }).toFile(`${out}/aircraft.webp`);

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
