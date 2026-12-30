"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RocketGlyph } from "@/components/motion/orbits";
import { cn } from "@/lib/utils";

const W = 1000, H = 760, CX = 452, CY = 372;
const TURNS = 1.6;
/** The path of a startup: a spiral that leaves the idea in the middle and widens with every stage. */
const at = (t: number) => {
  const a = -9.7 + t * TURNS * Math.PI * 2;
  const r = 66 + 409 * Math.pow(t, 0.95);
  return [CX + Math.cos(a) * r, CY - Math.sin(a) * r * 0.74] as const;
};
const SAMPLES = Array.from({ length: 241 }, (_, i) => at(i / 240));
const PATH = `M${SAMPLES.filter((_, i) => i % 2 === 0).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
const LENGTHS = SAMPLES.reduce<number[]>((all, [x, y], i) => [...all, i ? all[i - 1] + Math.hypot(x - SAMPLES[i - 1][0], y - SAMPLES[i - 1][1]) : 0], []);
const TOTAL = LENGTHS[LENGTHS.length - 1];
const lengthAt = (t: number) => {
  const i = Math.min(239, Math.floor(t * 240));
  return (LENGTHS[i] + (LENGTHS[i + 1] - LENGTHS[i]) * (t * 240 - i)) / TOTAL;
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * From idea to investment. The section is taller than the screen and its panel is sticky, so scrolling flies the rocket
 * along the spiral. Without scripts or with reduced motion (see .journey in globals.css) it is a normal block with every
 * stage listed, and the stages still work as buttons.
 */
export function Journey({ title, text, stages, action }: { title: string; text: string; stages: { title: string; text: string }[]; action: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const lit = useRef<SVGPathElement>(null);
  const rocket = useRef<SVGGElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const shown = useRef(0);
  const last = stages.length - 1;

  const draw = useCallback((p: number) => {
    const t = clamp(p);
    const [x, y] = at(t);
    const [bx, by] = at(Math.min(1, t + 0.004));
    const [ax, ay] = at(Math.max(0, t - 0.004));
    lit.current?.style.setProperty("stroke-dashoffset", String(1 - lengthAt(t)));
    rocket.current?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((Math.atan2(by - ay, bx - ax) * 180) / Math.PI).toFixed(1)}) scale(${(1.5 + t * 0.8).toFixed(2)})`);
    if (bar.current) bar.current.style.transform = `scaleY(${t.toFixed(4)})`;
    const now = Math.round(t * last);
    if (now !== shown.current) setActive((shown.current = now));
  }, [last]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    draw(0);
    let stop = () => {};
    let gone = false;
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const { gsap, ScrollTrigger } = await import("@/components/motion/gsap");
      if (gone) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const state = { p: 0 };
        // Rests on every stage for a moment instead of sliding past it
        const line = gsap.timeline({ defaults: { ease: "power1.inOut" }, onUpdate: () => draw(state.p), scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.7 } });
        for (let i = 1; i <= last; i++) line.to(state, { p: i / last, duration: 1 }, i === 1 ? 0.25 : "+=0.35");
        line.to({}, { duration: 0.3 });
      });
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("ts-motion", refresh);
      stop = () => {
        window.removeEventListener("ts-motion", refresh);
        media.revert();
      };
    }, { rootMargin: "100% 0px" });
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      stop();
    };
  }, [draw, last]);

  const go = (i: number) => {
    const el = root.current;
    if (!el) return;
    const room = el.offsetHeight - window.innerHeight;
    if (room < 200) return draw(i / last);
    // Same timing as the timeline above
    const total = 0.25 + last + 0.35 * (last - 1) + 0.3;
    const moment = i === 0 ? 0.05 : 0.25 + i + 0.35 * (i - 1) + 0.12;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (room * moment) / total, behavior: "smooth" });
  };

  return (
    <section ref={root} className="journey on-dark relative bg-brand-deep text-white" aria-labelledby="journey-title">
      <div className="journey-panel overflow-hidden">
        <div data-loop="" className="mx-auto grid w-full max-w-7xl items-center gap-x-10 px-4 md:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="relative z-10">
            <h2 id="journey-title" className="display-lg">{title}</h2>
            <p className="mt-3 max-w-sm text-sm text-white/70 md:text-[15px]">{text}</p>
            <div className="journey-list relative my-6 pl-5 lg:my-0 lg:mt-9">
              <span className="absolute bottom-2 left-0 top-2 w-px bg-white/20" aria-hidden />
              <span ref={bar} className="absolute bottom-2 left-0 top-2 w-px origin-top scale-y-0 bg-accent" aria-hidden />
              <ol>
                {stages.map((s, i) => (
                  <li key={s.title} data-on={i === active} className="journey-item">
                    <button type="button" onClick={() => go(i)} aria-current={i === active ? "step" : undefined} className="block w-full py-1.5 text-left text-[15px] font-semibold lg:py-2 lg:text-lg">{s.title}</button>
                    <div className="journey-text"><p className="max-w-sm overflow-hidden text-sm leading-relaxed text-white/75">{s.text}</p></div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-6 hidden lg:block">{action}</div>
          </div>

          <div className="journey-map relative mx-auto aspect-[1000/760] w-full max-w-[780px]">
            <div className="absolute aspect-square w-[46%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${(CX / W) * 100}%`, top: `${(CY / H) * 100}%` }} aria-hidden>
              <div className="breathe h-full w-full rounded-full bg-[radial-gradient(closest-side,rgb(131_201_244/0.55),rgb(37_137_255/0.2)_40%,transparent)]" />
            </div>
            {/* Decoration with endless motion has its own picture, so it does not repaint the route; phones go without it */}
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 hidden h-full w-full overflow-visible lg:block" fill="none" aria-hidden>
              {[130, 240, 355, 475].map((r, i) => (
                <g key={r} transform={`translate(${CX} ${CY}) scale(1 0.74)`}>
                  <g className="spin" style={{ "--spin-time": `${70 + i * 30}s`, animationDirection: i % 2 ? "reverse" : undefined } as React.CSSProperties}>
                    <circle r={r} stroke="#83c9f4" strokeOpacity={0.2 - i * 0.03} strokeWidth="1" strokeDasharray={i % 2 ? "2 12" : "60 14"} />
                    <circle cx={r} r={3.5 - i * 0.4} fill="#83c9f4" fillOpacity="0.8" />
                  </g>
                </g>
              ))}
              {Array.from({ length: 7 }, (_, i) => (
                <circle key={i} r={i % 3 ? 2 : 3} fill="#edf6ff" fillOpacity="0.9">
                  <animateMotion dur="15s" begin={`${-i * 2.15}s`} repeatCount="indefinite"><mpath href="#journey-route" /></animateMotion>
                </circle>
              ))}
            </svg>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible will-change-transform" fill="none" aria-hidden>
              <defs>
                <linearGradient id="trail" gradientUnits="userSpaceOnUse" x1="452" y1="372" x2="880" y2="160"><stop stopColor="#2589ff" /><stop offset="1" stopColor="#edf6ff" /></linearGradient>
              </defs>
              <path id="journey-route" d={PATH} stroke="#83c9f4" strokeOpacity="0.28" strokeWidth="1.5" />
              <path ref={lit} d={PATH} pathLength={1} stroke="url(#trail)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset="1" />
              {stages.map((s, i) => {
                const [x, y] = at(i / last);
                return (
                  <g key={s.title} transform={`translate(${x} ${y})`}>
                    <g className={cn("transition-[opacity,scale] duration-500", i === active ? "opacity-100" : "scale-50 opacity-0")}>
                      <g className="spin max-lg:[animation:none]" style={{ "--spin-time": "9s" } as React.CSSProperties}><circle r="34" stroke="#83c9f4" strokeWidth="1.25" strokeDasharray="20 8" /><circle cx="34" r="4" fill="#fff" /></g>
                    </g>
                    <circle r="9" fill={i <= active ? "#edf6ff" : "#062451"} stroke={i <= active ? "#2589ff" : "#83c9f4"} strokeWidth={i <= active ? 5 : 2} className="transition-all duration-500" />
                  </g>
                );
              })}
              <g ref={rocket} transform={`translate(${at(0).join(" ")})`}><RocketGlyph /></g>
            </svg>
            {stages.map((s, i) => {
              const [x, y] = at(i / last);
              const low = y > CY + 60;
              return (
                <button key={s.title} type="button" tabIndex={-1} aria-hidden onClick={() => go(i)} data-on={i === active} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }} className="group absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2">
                  <span className={cn("absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[13px] font-semibold transition-colors duration-300 md:text-[15px]", low ? "top-full" : "bottom-full", i === last && "mb-3 md:mb-8", i === active ? "text-white" : "text-accent/80 group-hover:text-white")}>{s.title}</span>
                  <span className={cn("journey-tip pointer-events-none absolute left-1/2 z-20 hidden w-52 -translate-x-1/2 rounded-lg bg-white p-3 text-left text-[13px] leading-snug text-brand-deep opacity-0 transition-[opacity,translate] duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:block", low ? "bottom-full translate-y-2" : "top-full -translate-y-2")}>{s.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
