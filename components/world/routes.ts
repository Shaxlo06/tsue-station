import { Vector3 } from "three";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { Track } from "./flight";

gsap.registerPlugin(ScrollTrigger);

/**
 * Which way the aircraft flies in which section. Every section has its own figure, laid through the space around its
 * picture: points have a place in the picture (0…1) and a depth, negative behind the page and positive towards the visitor.
 *
 * Space: 1 unit = 1 CSS pixel in the plane of the page (z = 0), origin in the middle of the window, y up, the eye at z = DISTANCE.
 */
export const DISTANCE = 1500;

type P = [u: number, v: number, z: number];
/** What the section looks like to the aircraft: `air` is the colour things take on far away, `dark` 0…1, `shadow` 0…1 on the page below. */
export type Mood = { air: string; dark: number; shadow: number };
export type Leg = Mood & { name: string; tracks: Track[]; pace: number; rest: number; reach: number };

const LIGHT: Mood = { air: "#e8f0f9", dark: 0, shadow: 1 }, DEEP: Mood = { air: "#0a2a5e", dark: 1, shadow: 0 }, BLUE: Mood = { air: "#1c5aa6", dark: 1, shadow: 0.35 };

/** Over the campus: in from the horizon on the left, low past the visitor above the lawns, a wide turn and out again to the right. */
const CAMPUS: P[] = [[-0.06, 0.1, -900], [0.1, 0.2, -420], [0.3, 0.44, -60], [0.56, 0.6, 60], [0.84, 0.44, -60], [1.02, 0.24, -420], [0.92, 0.08, -900], [0.76, 0.07, -1300], [0.9, 0.2, -640], [0.8, 0.4, -100], [0.52, 0.52, 40], [0.2, 0.42, -60], [0.0, 0.26, -420]];
/** Climbs in a spiral around the launch tower, then leaves in a wide descending arc. */
const LAUNCH: P[] = [[0.16, 0.8, 120], [0.5, 0.82, 380], [0.86, 0.7, 60], [0.72, 0.5, -360], [0.26, 0.42, -330], [0.12, 0.34, 100], [0.5, 0.24, 360], [0.86, 0.12, 60], [0.66, -0.02, -380], [0.1, -0.02, -760], [-0.22, 0.3, -560], [-0.1, 0.66, -160]];
/** A flyby: long and close along the exhibits, a wide turn, and the way back far behind them. */
const EXHIBIT: P[] = [[-0.12, 0.22, -100], [0.12, 0.3, 330], [0.5, 0.2, 470], [0.88, 0.1, 330], [1.14, 0.02, -120], [1.0, 0.0, -640], [0.6, 0.06, -900], [0.2, 0.0, -860], [-0.12, 0.06, -540]];
/** One figure for every stage of the journey, each a little higher than the one before. */
const JOURNEY: P[][] = [
  /* idea: circles over the desk */ [[0.24, 0.3, 60], [0.5, 0.36, 330], [0.8, 0.26, 60], [0.78, 0.12, -360], [0.5, 0.06, -520], [0.24, 0.14, -340]],
  /* team: a figure of eight, two circles that belong together */ [[0.5, 0.2, 0], [0.76, 0.32, 330], [1.0, 0.2, 40], [0.78, 0.08, -380], [0.5, 0.18, -60], [0.24, 0.32, 330], [0.02, 0.2, 40], [0.22, 0.08, -380]],
  /* prototype: a close look from the front, then behind the wall */ [[0.98, 0.16, 0], [0.8, 0.4, 380], [0.44, 0.46, 460], [0.12, 0.32, 240], [0.0, 0.12, -100], [0.3, 0.02, -480], [0.72, 0.02, -420]],
  /* incubation: long and calm */ [[0.04, 0.14, 60], [0.3, 0.26, 360], [0.7, 0.24, 360], [1.02, 0.1, 40], [0.98, 0.0, -420], [0.5, -0.05, -700], [0.06, 0.0, -420]],
  /* pilot: out into the world and back */ [[0.7, 0.08, 120], [0.3, 0.18, 380], [-0.14, 0.12, 200], [-0.4, 0.0, -420], [-0.2, -0.06, -1100], [0.36, -0.1, -1300], [0.86, -0.04, -900], [1.04, 0.02, -300]],
  /* investment: gathers height */ [[0.14, 0.44, 200], [0.5, 0.46, 460], [0.9, 0.32, 140], [0.82, 0.18, -380], [0.36, 0.14, -400], [0.1, 0.06, 60], [0.46, 0.02, 360], [0.94, -0.04, 0], [0.8, -0.08, -640], [0.2, -0.02, -760], [-0.06, 0.2, -260]],
];
/** Between the rooms of one row, a different way in each row. */
const ROWS: P[][] = [
  [[-0.03, 0.12, 40], [0.2, 0.3, 330], [0.48, 0.36, 400], [0.78, 0.26, 280], [1.03, 0.08, 0], [0.86, -0.06, -330], [0.62, 0.04, -200], [0.5, 0.2, 120], [0.34, 0.12, -40], [0.14, -0.08, -300]],
  [[1.03, 0.3, 120], [0.76, 0.44, 430], [0.44, 0.36, 380], [0.12, 0.2, 240], [-0.03, 0.04, -60], [0.18, -0.08, -380], [0.52, -0.1, -460], [0.88, -0.02, -260]],
  [[0.5, 0.46, 420], [0.18, 0.34, 260], [-0.02, 0.12, 0], [0.16, -0.06, -330], [0.4, 0.02, -160], [0.6, 0.26, 220], [0.84, 0.32, 330], [1.03, 0.14, 40], [0.88, -0.06, -330], [0.66, 0.04, -120], [0.68, 0.32, 200]],
];
/** Low and fast across the call to action, then a high turn back. */
const CTA: P[] = [[-0.08, 0.6, 60], [0.14, 0.74, 420], [0.34, 0.5, 300], [0.4, 0.14, -260], [0.7, 0.02, -900], [1.02, 0.1, -760], [0.86, 0.2, -1300], [0.4, 0.06, -1200], [0.04, 0.22, -520]];
/** Glides over the logos, hardly turning. */
const ORGS: P[] = [[0.02, 0.2, -120], [0.28, 0.12, 60], [0.6, 0.2, 120], [0.9, 0.14, 0], [1.02, 0.08, -480], [0.76, 0.0, -900], [0.4, 0.05, -900], [0.08, 0.02, -620]];
/** Sections that only exist when something is published. */
const CRUISE: P[][] = [
  [[0.1, 0.16, 60], [0.42, 0.24, 320], [0.8, 0.14, 160], [0.98, 0.06, -320], [0.6, 0.0, -760], [0.16, 0.02, -500]],
  [[0.94, 0.2, 100], [0.7, 0.32, 380], [0.44, 0.16, 0], [0.3, 0.02, -480], [0.62, -0.02, -880], [0.96, 0.02, -480]],
];

const top = () => window.scrollY;

export class Route {
  legs: Leg[] = [];
  index = 0;
  /** Stage of the leg (only the journey has several). */
  stage = 0;
  private triggers: ScrollTrigger[] = [];
  private sections: { el: Element; leg: Leg }[] = [];

  get leg() { return this.legs[this.index]; }
  get track() { return this.leg?.tracks[Math.min(this.stage, this.leg.tracks.length - 1)]; }
  /** Pixels a second the visitor scrolls. */
  get velocity() { return this.triggers[0]?.getVelocity() ?? 0; }

  /** How far the section has moved from the place its tracks were made for; it never drags the aircraft out of the window. */
  offset(vh: number) {
    const { rest, reach } = this.leg, d = top() - rest;
    return vh * reach * Math.tanh(d / (vh * Math.max(0.01, reach)));
  }

  read(vw: number, vh: number) {
    this.dispose();
    const small = vw < 768, k = small ? 0.5 : Math.min(1.1, Math.max(0.72, vw / 1440)), last = Math.max(0, document.documentElement.scrollHeight - vh);
    const legs: Leg[] = [];
    this.sections = [];
    const world = (x: number, y: number, z: number) => new Vector3(((x - vw / 2) * (DISTANCE - z)) / DISTANCE, ((vh / 2 - y) * (DISTANCE - z)) / DISTANCE, z);
    const across = (x: number) => Math.min(vw * (small ? 0.86 : 0.95), Math.max(vw * (small ? 0.14 : 0.05), x));
    /** Lays figures around a picture, as it stands when it is in the middle of the window. */
    const add = (el: Element, frame: Element, name: string, figures: P[][], mood: Mood, more: Partial<Leg> = {}) => {
      const r = frame.getBoundingClientRect();
      const rest = Math.min(last, Math.max(0, r.top + top() + r.height / 2 - vh * 0.52));
      const y0 = r.top + top() - rest;
      const inside = (y: number) => Math.min(vh * 0.86, Math.max(vh * (small ? 0.13 : 0.17), y));
      const tracks = figures.map((f) => new Track(f.map(([u, v, z]) => world(across(r.left + u * r.width), inside(y0 + v * r.height), z * k))));
      const leg: Leg = { name, tracks, pace: 1, rest, reach: 0.3, ...mood, ...more };
      legs.push(leg);
      this.sections.push({ el, leg });
      return leg;
    };

    let cruise = 0;
    for (const el of document.querySelectorAll<HTMLElement>("main section, footer")) {
      const find = (s: string) => el.querySelector(s), dark = el.classList.contains("on-dark");
      if (el.matches("[data-hero]")) {
        const leg = add(el, el, "hero", [], { air: "#5b86b8", dark: 1, shadow: 0 }, { rest: 0, reach: 0.42 });
        leg.tracks = [this.hero(vw, vh, k, small, world)];
      } else if (find("[data-campus]")) add(el, find("[data-campus]")!, "campus", [CAMPUS], { air: "#b4cbe4", dark: 0.7, shadow: 0 }, { reach: 0.2 });
      else if (find("[data-scene=launch]")) add(el, find("[data-scene=launch]")!, "launch", [LAUNCH], LIGHT, { pace: 0.94 });
      else if (find("[data-scene=exhibit]")) add(el, find("[data-scene=exhibit]")!, "exhibit", [EXHIBIT], LIGHT, { pace: 1.12 });
      else if (el.matches("[data-journey]")) {
        const panel = find("[data-journey-panel]")!, view = find("[data-scene=journey]")!, from = el.getBoundingClientRect().top + top(), pinned = el.offsetHeight - (panel as HTMLElement).offsetHeight > vh * 0.5;
        const leg = add(el, view, "journey", JOURNEY, DEEP, { pace: 0.94, reach: pinned ? 0.02 : 0.3 });
        if (pinned) {
          // The panel stands still while the stages go by: measured as it stands then
          const p = panel.getBoundingClientRect(), v = view.getBoundingClientRect(), y0 = v.top - p.top;
          leg.rest = from;
          leg.tracks = JOURNEY.map((f) => new Track(f.map(([u, w, z]) => world(across(v.left + u * v.width), Math.max(vh * 0.17, y0 + w * v.height), z * k))));
        }
      } else if (find("[data-tone]")) {
        const cards = [...el.querySelectorAll<HTMLElement>("[data-tone]")], rows = new Map<number, HTMLElement[]>();
        for (const c of cards) { const y = Math.round(c.offsetTop / 40); rows.set(y, [...(rows.get(y) ?? []), c]); }
        [...rows.values()].forEach((row, i) => {
          const figure = ROWS[i % ROWS.length], a = row[0].getBoundingClientRect(), b = row[row.length - 1].getBoundingClientRect();
          const frame = { getBoundingClientRect: () => new DOMRect(a.left, a.top, b.right - a.left, a.height) } as Element;
          add(i ? row[0] : el, frame, `row-${i}`, [figure], LIGHT, { pace: [1, 1.1, 0.96][i % 3] });
        });
      } else if (el.matches("[data-cta]")) add(el, el, "cta", [CTA], BLUE, { pace: 1.15 });
      else if (el.matches("[data-orgs]")) add(el, el, "orgs", [ORGS], LIGHT, { pace: 0.88 });
      else if (el.matches("footer")) {
        // Away from the visitor, towards the horizon; there it keeps circling, no more than a glint
        const leg = add(el, el, "footer", [], DEEP, { pace: 1.25, rest: last, reach: 0.12 });
        const low = Math.max(vh * 0.5, vh - (el as HTMLElement).offsetHeight * (small ? 0.9 : 0.26)), x = small ? 0.72 : 0.2;
        const far = [[-0.1, 0.02, -4700], [0.0, -0.03, -5500], [0.12, 0.0, -5100], [0.03, 0.04, -4300]].map(([u, v, z]) => world(vw * (x + u), low + vh * v, z * Math.max(0.8, k)));
        leg.tracks = [new Track(far)];
      } else add(el, el, `cruise-${cruise}`, [CRUISE[cruise++ % CRUISE.length]], dark ? DEEP : LIGHT);
    }
    this.legs = legs;
    this.sections.forEach(({ el, leg }, i) => {
      if (!i) { this.triggers.push(ScrollTrigger.create({ trigger: document.documentElement, start: 0, end: "max" })); return; }
      const start = leg.name === "footer" ? "top 84%" : leg.name === "journey" ? "top 46%" : "top 58%";
      this.triggers.push(ScrollTrigger.create({ trigger: el, start, end: "max", onEnter: () => this.go(i), onLeaveBack: () => this.go(i - 1) }));
      if (leg.name === "journey") this.triggers.push(ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onUpdate: (t) => { this.stage = Math.round(t.progress * 5); } }));
    });
    this.index = 0;
    for (let i = 1, t = 1; i < this.sections.length; i++, t++) {
      if (this.triggers[t].start <= top()) this.index = i;
      if (this.sections[i].leg.name === "journey") this.stage = Math.round(this.triggers[++t].progress * 5);
    }
  }

  private go(i: number) { this.index = i; }

  /**
   * Around the headline: in front of its upper edge, behind its letters, and on every second round out over the campus and
   * back close to the visitor.
   */
  private hero(vw: number, vh: number, k: number, small: boolean, world: (x: number, y: number, z: number) => Vector3) {
    const r = document.querySelector("[data-letters]")?.getBoundingClientRect() ?? new DOMRect(vw * 0.25, vh * 0.35, vw * 0.5, vh * 0.2);
    const y = r.top + top(), h = r.height, low = small ? vh * 0.8 : vh * 0.84;
    const points: P[] = small
      ? [[vw * 0.14, y + h * 0.5, 0], [vw * 0.26, y - vh * 0.05, 420], [vw * 0.55, y - vh * 0.1, 560], [vw * 0.84, y - vh * 0.07, 200], [vw * 0.9, y + h * 0.4, -420], [vw * 0.68, y + h * 0.7, -840], [vw * 0.3, y + h * 0.36, -860], [vw * 0.1, y + h * 0.4, -500],
        [vw * 0.14, low - vh * 0.06, 60], [vw * 0.4, low + vh * 0.03, 480], [vw * 0.84, low - vh * 0.06, 160], [vw * 0.9, y, -900], [vw * 0.6, y - vh * 0.12, -2300], [vw * 0.2, y - vh * 0.1, -1900], [vw * 0.1, y - vh * 0.02, -760]]
      : [[vw * 0.1, y + h * 1.25, 40], [vw * 0.2, y + h * 0.72, 380], [vw * 0.4, y - 34, 500], [vw * 0.66, y - 74, 330], [vw * 0.88, y - 10, -60], [vw * 0.9, y + h * 0.7, -560], [vw * 0.68, y + h * 0.78, -820], [vw * 0.42, y + h * 0.4, -860], [vw * 0.18, y + h * 0.2, -560],
        [vw * 0.08, y + h * 1.0, -60], [vw * 0.2, low, 380], [vw * 0.5, low + vh * 0.03, 560], [vw * 0.84, low - vh * 0.1, 320], [vw * 0.96, vh * 0.4, -420], [vw * 0.82, vh * 0.2, -1500], [vw * 0.56, vh * 0.16, -2300], [vw * 0.28, vh * 0.2, -2000], [vw * 0.09, vh * 0.36, -900]];
    return new Track(points.map(([x, sy, z]) => world(x, sy, z * k)));
  }

  dispose() {
    for (const t of this.triggers) t.kill();
    this.triggers = [];
  }
}
