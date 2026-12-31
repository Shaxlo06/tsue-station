import { LinearFilter, type Texture } from "three";
import { sheet, type Pen } from "./studio";

/** What the displays of the product scenes show: working surfaces without invented figures. */

const font = () => getComputedStyle(document.body).fontFamily;
const panel = (c: Pen, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const slope = (c: Pen, x0: number, y0: number, x1: number, y1: number, a: string, b: string) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
let logo: HTMLImageElement | null = null;
/** The emblem has to be there before the first screen is drawn. */
export async function loadEmblem() {
  if (logo) return;
  const i = new Image(); i.src = "/brand/logo-light.webp";
  await i.decode().then(() => { logo = i; }).catch(() => undefined);
}
const emblem = (c: Pen, x: number, y: number, h: number) => { if (logo) c.drawImage(logo, x, y, (h * logo.naturalWidth) / logo.naturalHeight, h); };
const curve = (c: Pen, x: number, y: number, w: number, h: number, upto = 1) => { c.beginPath(); for (let i = 0; i <= 40 * upto; i++) { const t = i / 40; const v = 0.12 + 0.7 * t * t + 0.1 * Math.sin(t * 9); c[i ? "lineTo" : "moveTo"](x + w * t, y + h * (1 - v)); } };

const INK = { plain: "#d5deec", key: "#82b4ff", name: "#8fe0c0", text: "#f0c17f", note: "#6f819b", type: "#c9a5f7" };
const CODE: [number, [keyof typeof INK, string][]][] = [
  [0, [["key", "import"], ["plain", " { idea, team } "], ["key", "from"], ["text", " \"./station\""], ["plain", ";"]]],
  [0, []],
  [0, [["note", "// from the first sketch to a product people use"]]],
  [0, [["key", "export async function"], ["name", " build"], ["plain", "("], ["plain", "idea: "], ["type", "Idea"], ["plain", ") {"]]],
  [1, [["key", "const"], ["plain", " design = "], ["key", "await"], ["name", " sketch"], ["plain", "(idea);"]]],
  [1, [["key", "const"], ["plain", " prototype = "], ["key", "await"], ["name", " assemble"], ["plain", "(design, team);"]]],
  [1, []],
  [1, [["key", "for await"], ["plain", " ("], ["key", "const"], ["plain", " feedback "], ["key", "of"], ["name", " listen"], ["plain", "(prototype)) {"]]],
  [2, [["plain", "prototype."], ["name", "improve"], ["plain", "(feedback);"]]],
  [1, [["plain", "}"]]],
  [1, [["key", "return"], ["name", " launch"], ["plain", "(prototype, { from: "], ["text", "\"TSUE STATION\""], ["plain", " });"]]],
  [0, [["plain", "}"]]],
];
const LENGTH = CODE.reduce((n, [, l]) => n + l.reduce((a, [, s]) => a + s.length, 0) + 1, 0);

/** The display of the notebook, 1160 × 700: code is typed, then it becomes a design, then a working screen. `stage` 0…3. */
export function workbench() {
  const W = 1160, H = 700, s = sheet(W * 0.75, H * 0.75, (p) => p.scale(0.75, 0.75), true), c = s.pen;
  s.map.generateMipmaps = false; s.map.minFilter = LinearFilter; // it changes many times a second
  const chrome = (dark: boolean, tab: string) => {
    c.fillStyle = dark ? "#0d1524" : "#eef2f7"; c.fillRect(0, 0, W, H);
    c.fillStyle = dark ? "#141f33" : "#ffffff"; c.fillRect(0, 0, W, 50);
    ["#ff6159", "#ffbd2e", "#28c941"].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(28 + i * 24, 25, 7, 0, 7); c.fill(); });
    panel(c, 120, 11, 190, 39, 9, dark ? "#0d1524" : "#eef2f7"); c.fillStyle = dark ? "#c9d6ea" : "#1b3358"; c.font = `500 17px ${font()}`; c.fillText(tab, 142, 37);
  };
  const editor = (t: number) => {
    chrome(true, "startup.ts");
    c.fillStyle = "#101a2c"; c.fillRect(0, 50, 176, H - 50);
    ["station", "idea.ts", "team.ts", "design.ts", "startup.ts", "feedback.ts", "launch.ts"].forEach((f, i) => { if (i === 4) panel(c, 8, 82 + i * 38, 160, 32, 6, "#1d3558"); c.fillStyle = i === 4 ? "#ffffff" : "#8fa1bd"; c.font = `${i ? 400 : 600} 16px ${font()}`; c.fillText(f, i ? 34 : 18, 104 + i * 38); });
    let left = Math.floor(LENGTH * Math.min(1, t)), x = 0, y = 0;
    c.font = "500 22px ui-monospace, Consolas, Menlo, monospace";
    CODE.forEach(([indent, line], i) => {
      if (left <= 0) return;
      y = 104 + i * 44; c.fillStyle = "#40516d"; c.fillText(String(i + 1).padStart(2), 196, y); x = 246 + indent * 34;
      for (const [ink, words] of line) { const part = words.slice(0, Math.max(0, left)); left -= words.length; c.fillStyle = INK[ink]; c.fillText(part, x, y); x += c.measureText(part).width; }
      left--;
    });
    if (Math.sin(t * 90) > -0.3) { c.fillStyle = "#6fb4ff"; c.fillRect(x + 3, y - 19, 3, 25); }
  };
  const studio = (t: number) => {
    chrome(false, "startup.design");
    c.fillStyle = "#ffffff"; c.fillRect(0, 50, 64, H - 50); c.fillRect(W - 210, 50, 210, H - 50);
    for (let i = 0; i < 7; i++) { c.strokeStyle = i === 1 ? "#0b62c4" : "#7487a3"; c.lineWidth = 2.6; c.beginPath(); const y = 92 + i * 52; if (i % 3 === 0) c.rect(21, y - 10, 21, 21); else if (i % 3 === 1) { c.moveTo(22, y - 11); c.lineTo(42, y + 1); c.lineTo(32, y + 3); c.lineTo(27, y + 12); c.closePath(); } else c.arc(32, y, 11, 0, 7); c.stroke(); }
    ["#0b57a8", "#3d8fe0", "#a5d8ff", "#e2b65c", "#1f9d6b", "#0a2450"].forEach((f, i) => panel(c, W - 188 + (i % 3) * 56, 90 + Math.floor(i / 3) * 56, 46, 46, 10, f));
    for (let i = 0; i < 3; i++) { panel(c, W - 188, 236 + i * 58, 160, 8, 4, "#dbe4ef"); const v = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 5 + i * 2)); panel(c, W - 188, 236 + i * 58, 160 * v, 8, 4, "#0b62c4"); c.fillStyle = "#fff"; c.strokeStyle = "#0b62c4"; c.lineWidth = 3; c.beginPath(); c.arc(W - 188 + 160 * v, 240 + i * 58, 9, 0, 7); c.fill(); c.stroke(); }
    const boards = [128, 398, 668];
    boards.forEach((x, k) => {
      const done = ease(t * 3.4 - k * 0.8); c.save(); c.shadowColor = "rgba(20,50,100,.18)"; c.shadowBlur = 26; c.shadowOffsetY = 10; panel(c, x, 96, 230, 540, 26, "#ffffff"); c.restore();
      c.save(); c.beginPath(); c.roundRect(x, 96, 230, 540, 26); c.clip();
      const block = (dx: number, dy: number, w: number, h: number, r: number, fill: string | CanvasGradient) => { c.setLineDash([7, 6]); c.strokeStyle = "#9db1cc"; c.lineWidth = 2; c.beginPath(); c.roundRect(x + dx, 96 + dy, w, h, r); c.stroke(); c.setLineDash([]); c.globalAlpha = done; panel(c, x + dx, 96 + dy, w, h, r, fill); c.globalAlpha = 1; };
      if (k === 0) { block(18, 26, 194, 150, 16, slope(c, x, 120, x + 200, 280, "#0b57a8", "#4ba3f2")); for (let i = 0; i < 4; i++) block(18, 198 + i * 72, 194, 56, 13, i % 2 ? "#e6f0fb" : "#f1f5fa"); }
      if (k === 1) { block(18, 26, 90, 90, 16, "#d8e9fb"); block(122, 26, 90, 90, 16, "#fbeccb"); block(18, 136, 194, 210, 16, "#eef4fb"); c.strokeStyle = "#0b62c4"; c.lineWidth = 5; c.globalAlpha = done; curve(c, x + 32, 250, 166, 170, done); c.stroke(); c.globalAlpha = 1; block(18, 370, 194, 60, 13, "#f1f5fa"); block(18, 446, 194, 54, 27, "#0b57a8"); }
      if (k === 2) { block(65, 40, 100, 100, 50, slope(c, x + 60, 130, x + 160, 240, "#e2b65c", "#f7dc9b")); block(35, 160, 160, 18, 9, "#17335e"); block(55, 190, 120, 12, 6, "#a9bad2"); for (let i = 0; i < 6; i++) block(18 + (i % 3) * 67, 232 + Math.floor(i / 3) * 76, 60, 64, 14, ["#d8e9fb", "#d6f1e5", "#fbeccb"][i % 3]); block(18, 446, 194, 54, 27, "#0b57a8"); }
      c.restore();
    });
    const k = Math.min(2, Math.floor(t * 3)), cx = boards[k] + 60 + 130 * (0.5 + 0.5 * Math.sin(t * 11)), cy = 260 + 200 * (0.5 + 0.5 * Math.sin(t * 7.3 + 1));
    c.strokeStyle = "#0b62c4"; c.lineWidth = 2; c.strokeRect(boards[k] - 6, 90, 242, 552); for (const [dx, dy] of [[-6, -6], [236, -6], [-6, 546], [236, 546]]) { c.fillStyle = "#fff"; c.fillRect(boards[k] + dx - 5, 96 + dy - 5, 10, 10); c.strokeRect(boards[k] + dx - 5, 96 + dy - 5, 10, 10); }
    c.fillStyle = "#e07b2c"; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 9, cy + 28); c.lineTo(cx + 14, cy + 17); c.lineTo(cx + 26, cy + 15); c.closePath(); c.fill();
  };
  let shown = -1;
  return {
    map: s.map,
    /** `write` 0…1 code, 1…2 design. */
    draw(write: number) {
      const step = Math.round(write * 32); if (step === shown) return; shown = step;
      if (write < 1) editor(write); else studio(Math.min(1, write - 1));
      if (write > 0.94 && write < 1.06) { c.fillStyle = `rgba(255,255,255,${0.5 * (1 - Math.abs(write - 1) / 0.06)})`; c.fillRect(0, 0, W, H); }
      s.map.needsUpdate = true;
    },
  };
}

export type AppWords = { steps: string[]; cta: string };
export type Piece = { w: number; h: number; r: number; at: [number, number]; map: Texture };
const SHARP = 400; // pixels of the picture for one unit of the phone

/** The application of the phone: an empty screen and the pieces from which it is assembled, in units of the handset. */
export function application(words: AppWords): { base: Texture; pieces: Piece[] } {
  const f = font();
  const fit = (c: Pen, text: string, weight: number, size: number, width: number) => { do { c.font = `${weight} ${size}px ${f}`; size -= 1; } while (c.measureText(text).width > width && size > 9); };
  const base = sheet(552, 1192, (c) => {
    c.fillStyle = slope(c, 0, 0, 0, 1192, "#f7faff", "#dde9f7"); c.fillRect(0, 0, 552, 1192);
    c.fillStyle = "#0a2450"; c.font = `600 28px ${f}`; c.fillText("9:41", 56, 72);
    for (let i = 0; i < 4; i++) c.fillRect(424 + i * 9, 68 - i * 5, 6, 4 + i * 5);
    c.strokeStyle = "#0a2450"; c.lineWidth = 2.5; c.beginPath(); c.roundRect(468, 51, 36, 19, 6); c.stroke(); c.fillRect(472, 55, 24, 11);
    c.beginPath(); c.roundRect(196, 1168, 160, 7, 4); c.fill();
  }).map;
  const piece = (w: number, h: number, r: number, at: [number, number], draw: (c: Pen, w: number, h: number) => void): Piece => ({ w, h, r, at, map: sheet(Math.round(w * SHARP), Math.round(h * SHARP), (c) => draw(c, w * SHARP, h * SHARP)).map });
  return { base, pieces: [
    piece(1.22, 0.7, 0.1, [0, 0.8], (c, w, h) => {
      c.fillStyle = slope(c, 0, 0, w, h, "#07336e", "#2b86e0"); c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(w * 0.98, h * 1.05, 60 + i * 44, Math.PI, Math.PI * 1.6); c.stroke(); }
      emblem(c, 30, 30, 92); c.fillStyle = "#fff"; c.font = `700 54px ${f}`; c.fillText("TSUE", 32, h - 74); c.fillText("STATION", 32, h - 24);
    }),
    piece(1.22, 0.98, 0.1, [0, -0.09], (c, w, h) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
      words.steps.forEach((s, i) => { const y = 40 + i * 78; if (i) { c.fillStyle = "#e6edf6"; c.fillRect(84, y - 40, w - 110, 2); } c.fillStyle = i < 3 ? "#1f9d6b" : "#d3e2f3"; c.beginPath(); c.arc(46, y, 19, 0, 7); c.fill(); if (i < 3) { c.strokeStyle = "#fff"; c.lineWidth = 5; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(37, y + 1); c.lineTo(44, y + 8); c.lineTo(56, y - 7); c.stroke(); } c.fillStyle = "#0a2450"; fit(c, s, 600, 30, w - 120); c.fillText(s, 86, y + 10); });
    }),
    piece(0.59, 0.4, 0.09, [-0.315, -0.84], (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); curve(c, 18, 20, w - 36, h - 44); c.strokeStyle = "#0b62c4"; c.lineWidth = 7; c.lineCap = "round"; c.stroke(); c.lineTo(w - 18, h - 20); c.lineTo(18, h - 20); c.closePath(); c.fillStyle = slope(c, 0, 0, 0, h, "rgba(43,134,224,.45)", "rgba(43,134,224,0)"); c.fill(); }),
    piece(0.59, 0.4, 0.09, [0.315, -0.84], (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.lineWidth = 20; c.lineCap = "round"; for (const [col, a, b] of [["#dbe7f5", 0, 6.283], ["#e2b65c", -1.57, 2.6]] as const) { c.strokeStyle = col; c.beginPath(); c.arc(w / 2, h / 2, 48, a, b); c.stroke(); } }),
    piece(1.22, 0.21, 0.105, [0, -1.2], (c, w, h) => { c.fillStyle = "#0b57a8"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; fit(c, words.cta, 600, 32, w - 90); c.textAlign = "center"; c.fillText(words.cta, w / 2, h / 2 + 11); }),
  ] };
}

/** The phone as a base of the columns: a map of the market. */
export const plate = () => sheet(552, 1192, (c) => {
  c.fillStyle = slope(c, 0, 0, 552, 1192, "#0a3777", "#071d42"); c.fillRect(0, 0, 552, 1192); c.strokeStyle = "rgba(125,190,255,.32)"; c.lineWidth = 1.5;
  for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * 46, 0); c.lineTo(i * 46, 1192); c.stroke(); } for (let i = 1; i < 26; i++) { c.beginPath(); c.moveTo(0, i * 46); c.lineTo(552, i * 46); c.stroke(); }
}).map;

/** Rising and falling prices as a drawing on glass; it carries no figures. */
export const candles = () => sheet(900, 460, (c) => {
  c.clearRect(0, 0, 900, 460); panel(c, 2, 2, 896, 456, 34, "rgba(9,42,94,.78)"); c.strokeStyle = "rgba(190,222,255,.85)"; c.lineWidth = 3; c.beginPath(); c.roundRect(3, 3, 894, 454, 34); c.stroke();
  c.strokeStyle = "rgba(190,222,255,.22)"; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(36, i * 92); c.lineTo(864, i * 92); c.stroke(); }
  let y = 350; for (let i = 0; i < 19; i++) { const d = 40 * Math.sin(i * 1.9) + 19 + 9 * Math.sin(i * 0.7), top = Math.min(y, y - d), h = Math.max(8, Math.abs(d)), up = d > 0; c.fillStyle = c.strokeStyle = up ? "#7ce3b6" : "#ff9d8f"; c.fillRect(48 + i * 43, top, 22, h); c.beginPath(); c.moveTo(59 + i * 43, top - 18); c.lineTo(59 + i * 43, top + h + 18); c.stroke(); y -= d; }
}).map;

/** The work of a university employee: a plan of a service on the large display. */
export const plan = () => sheet(1256, 736, (c) => {
  c.fillStyle = slope(c, 0, 0, 1256, 736, "#0a2f66", "#0f5bb5"); c.fillRect(0, 0, 1256, 736); c.fillStyle = "rgba(255,255,255,.09)"; for (let y = 30; y < 736; y += 34) for (let x = 30; x < 1256; x += 34) c.fillRect(x, y, 3, 3);
  emblem(c, 40, 34, 74); c.fillStyle = "#fff"; c.font = `700 34px ${font()}`; c.fillText("TSUE STATION", 178, 84);
}).map;
/** Pieces of the interface around the workstation. */
export const widget = (kind: number) => sheet(480, 320, (c) => {
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, 480, 320);
  if (kind === 0) { curve(c, 34, 40, 412, 230); c.strokeStyle = "#0b62c4"; c.lineWidth = 11; c.lineCap = "round"; c.stroke(); c.lineTo(446, 286); c.lineTo(34, 286); c.closePath(); c.fillStyle = slope(c, 0, 40, 0, 290, "rgba(43,134,224,.5)", "rgba(43,134,224,0)"); c.fill(); }
  if (kind === 1) { const at = [[90, 160], [240, 80], [240, 240], [390, 160]]; c.strokeStyle = "#9cc3ee"; c.lineWidth = 7; for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3]]) { c.beginPath(); c.moveTo(at[a][0], at[a][1]); c.lineTo(at[b][0], at[b][1]); c.stroke(); } at.forEach(([x, y], i) => { c.fillStyle = ["#0b57a8", "#1f9d6b", "#e2b65c", "#0b57a8"][i]; c.beginPath(); c.arc(x, y, 36, 0, 7); c.fill(); }); }
  if (kind === 2) for (let i = 0; i < 3; i++) { const y = 66 + i * 94; c.fillStyle = i < 2 ? "#1f9d6b" : "#d3e2f3"; c.beginPath(); c.arc(64, y, 26, 0, 7); c.fill(); if (i < 2) { c.strokeStyle = "#fff"; c.lineWidth = 7; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(52, y + 1); c.lineTo(61, y + 10); c.lineTo(77, y - 9); c.stroke(); } panel(c, 118, y - 13, [290, 220, 260][i], 26, 13, i < 2 ? "#17457f" : "#b9cde4"); }
}).map;
