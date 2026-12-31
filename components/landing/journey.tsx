"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * From idea to investment: six rooms on one line (journey() in scenes.ts). The section is taller than the window and its
 * panel is sticky, so scrolling moves the camera from room to room, forwards and backwards. Without scripts or with
 * reduced motion (see .journey in globals.css) it is a normal block with all texts and a still of each room.
 */
export function Journey({ title, text, stages, action }: { title: string; text: string; stages: { title: string; text: string }[]; action: React.ReactNode }) {
  const root = useRef<HTMLElement>(null), panel = useRef<HTMLDivElement>(null), bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const last = stages.length - 1;

  const show = useCallback((position: number) => {
    window.dispatchEvent(new CustomEvent("ts-scene", { detail: { scene: "journey", value: position } }));
    if (bar.current) bar.current.style.transform = `scaleY(${(position / last).toFixed(4)})`;
    setActive(Math.round(position));
  }, [last]);
  /** How far the section can be scrolled while its panel stands still; 0 where it does not stick. */
  const travel = () => Math.max(0, (root.current?.offsetHeight ?? 0) - (panel.current?.offsetHeight ?? 0));

  useEffect(() => {
    const onScroll = () => {
      const way = travel();
      if (way > 200) show(clamp(-root.current!.getBoundingClientRect().top / way) * last);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [last, show]);

  const go = (i: number) => {
    const way = travel();
    if (way > 200) window.scrollTo({ top: root.current!.getBoundingClientRect().top + window.scrollY + (way * i) / last, behavior: "smooth" });
    else show(i);
  };

  return (
    <section ref={root} data-journey="" className="journey on-dark relative bg-brand-deep text-white" aria-labelledby="journey-title">
      <div ref={panel} data-journey-panel="" className="journey-panel overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-x-8 gap-y-4 px-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
          <div className="above lg:self-end">
            <h2 id="journey-title" data-split="flip" className="display-lg">{title}</h2>
            <p className="mt-3 max-w-sm text-[15px] text-white/75">{text}</p>
          </div>
          <div data-scene="journey" className="journey-view scene relative -mx-4 aspect-[1.4] lg:row-span-2 lg:-ml-6">
            {stages.map((s, i) => <Image key={s.title} src={`/scenes/journey-${i}.webp`} alt="" fill sizes="(min-width: 1024px) 64vw, 100vw" className="scene-still object-contain" style={{ opacity: i === active ? undefined : 0 }} />)}
            <canvas className="absolute inset-0 h-full w-full" aria-hidden />
          </div>
          <div className="above lg:self-start">
            <div className="relative pl-5">
              <span className="absolute bottom-2 left-0 top-2 w-px bg-white/20" aria-hidden />
              <span ref={bar} className="absolute bottom-2 left-0 top-2 w-px origin-top bg-accent" style={{ transform: "scaleY(0)" }} aria-hidden />
              <ol className="journey-list">
                {stages.map((s, i) => (
                  <li key={s.title} data-on={i === active} className="journey-item">
                    <button type="button" onClick={() => go(i)} aria-current={i === active ? "step" : undefined} className="block w-full py-1.5 text-left text-lg font-semibold">{s.title}</button>
                    <div className="journey-text"><p className="max-w-sm overflow-hidden text-[15px] leading-relaxed text-white/80">{s.text}</p></div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-5 hidden lg:block">{action}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
