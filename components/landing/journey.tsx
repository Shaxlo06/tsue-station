"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { paintJourney } from "@/components/motion/journey-scene";
import { useCanvas, type Stage } from "@/components/motion/use-canvas";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * From idea to investment. The section is taller than the screen and its panel is sticky, so scrolling flies the
 * camera from platform to platform (components/motion/journey-scene.ts). Without scripts or with reduced motion (see .journey
 * in globals.css) it is a normal block with every stage listed, and the stages still work as buttons.
 */
export function Journey({ title, text, stages, action }: { title: string; text: string; stages: { title: string; text: string }[]; action: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const shown = useRef(0);
  const progress = useRef(0);
  const last = stages.length - 1;

  const draw = useCallback((p: number) => {
    const t = clamp(p);
    progress.current = t * last;
    if (bar.current) bar.current.style.transform = `scaleY(${t.toFixed(4)})`;
    const now = Math.round(t * last);
    if (now !== shown.current) setActive((shown.current = now));
  }, [last]);
  const eased = useRef(0);
  const paint = useCallback((stage: Stage) => {
    eased.current += (progress.current - eased.current) * Math.min(1, stage.dt * 9);
    paintJourney(stage, eased.current);
  }, []);
  const canvas = useCanvas(paint);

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
    if (room < 200) {
      // Nothing to scroll through: show the stage at once
      draw(i / last);
      window.dispatchEvent(new Event("ts-motion"));
      return;
    }
    // Same timing as the timeline above
    const total = 0.25 + last + 0.35 * (last - 1) + 0.3;
    const moment = i === 0 ? 0.05 : 0.25 + i + 0.35 * (i - 1) + 0.12;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (room * moment) / total, behavior: "smooth" });
  };

  return (
    <section ref={root} className="journey on-dark relative bg-brand-deep text-white" aria-labelledby="journey-title">
      <div className="journey-panel relative overflow-hidden">
        <canvas ref={canvas} className="journey-canvas" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-x-10 px-4 md:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="relative z-10">
            <h2 id="journey-title" className="display-lg">{title}</h2>
            <p className="mt-3 max-w-sm text-sm text-white/70 md:text-[15px]">{text}</p>
            <div className="journey-list relative my-6 pl-5 lg:my-0 lg:mt-9">
              <span className="absolute bottom-2 left-0 top-2 w-px bg-white/20" aria-hidden />
              <span ref={bar} className="absolute bottom-2 left-0 top-2 w-px origin-top bg-accent" style={{ transform: "scaleY(0)" }} aria-hidden />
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

          <div className="journey-map" />
        </div>
      </div>
    </section>
  );
}
