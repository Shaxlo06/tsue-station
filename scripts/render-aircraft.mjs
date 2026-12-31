/**
 * Renders public/scenes/aircraft-3d.webp, the still of the aircraft for devices without WebGL, from components/world/aircraft-model.ts.
 *   npm i --no-save playwright-core esbuild && node scripts/render-aircraft.mjs
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import esbuild from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = process.cwd();
const entry = `
  import * as T from "three";
  import { buildAircraft } from "@/components/world/aircraft-model";
  import { skylight } from "@/components/world/sky";
  window.render = async (lettering) => {
    const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.setSize(1200, 1200); gl.toneMapping = T.NeutralToneMapping; gl.shadowMap.enabled = true;
    const scene = new T.Scene(), craft = buildAircraft(false), image = new Image();
    image.src = lettering; await image.decode();
    craft.dress(image); craft.update(1, 0.8);
    scene.environment = skylight(gl, 256).texture; scene.environmentIntensity = 0.95;
    const sun = new T.DirectionalLight("#fff1da", 2.7);
    sun.position.set(-1, 1.44, 1.24); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.004;
    Object.assign(sun.shadow.camera, { left: -0.7, right: 0.7, top: 0.7, bottom: -0.7, near: 0.1, far: 6 });
    // Climbing to the upper right, as on the logo
    const nose = new T.Vector3(0.64, 0.7, 0.32).normalize(), up = new T.Vector3(-0.45, 0.35, 0.82), side = new T.Vector3().crossVectors(up, nose).normalize();
    craft.root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, new T.Vector3().crossVectors(nose, side), nose));
    scene.add(craft.root, sun);
    const eye = new T.PerspectiveCamera(24, 1, 0.1, 20); eye.position.z = 2.9;
    gl.render(scene, eye);
    return gl.domElement.toDataURL();
  };`;
const { outputFiles } = await esbuild.build({ stdin: { contents: entry, resolveDir: root }, bundle: true, write: false, alias: { "@": root } });
const browser = await chromium.launch({ channel: "msedge", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
await page.addScriptTag({ content: outputFiles[0].text });
const lettering = `data:image/webp;base64,${(await readFile(path.join(root, "public/brand/wordmark-navy.webp"))).toString("base64")}`;
const url = await page.evaluate((x) => window.render(x), lettering);
await browser.close();
const cut = await sharp(Buffer.from(url.split(",")[1], "base64")).trim().png().toBuffer();
await sharp(cut).resize(600, 600, { fit: "contain", background: "#0000" }).webp({ quality: 86 }).toFile(path.join(root, "public/scenes/aircraft-3d.webp"));
