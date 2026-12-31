"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * From an idea to a real product: one 3D scene (components/world/story.ts) whose objects turn into one another while the
 * visitor scrolls. The panel stands still meanwhile, and night becomes day. Without scripts or with reduced motion
 * (.story in globals.css) it is a normal block with a still of every step.
 */
export function Story({ title, steps, cta }: { title: string; steps: { title: string; text: string }[]; cta: string }) {
  const root = useRef<HTMLElement>(null), panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const last = steps.length - 1;

  const show = useCallback((position: number) => {
    window.dispatchEvent(new CustomEvent("ts-scene", { detail: { scene: "story", value: position } }));
    const day = smooth(position, 1.3, 1.85);
    panel.current?.style.setProperty("--day", day.toFixed(3));
    panel.current?.style.setProperty("--at", position.toFixed(3));
    if (panel.current) panel.current.dataset.day = String(day > 0.5);
    setActive(Math.round(position));
  }, []);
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
    <section ref={root} data-story="" className="story relative" aria-labelledby="story-title">
      <div ref={panel} data-story-panel="" data-day="false" className="story-panel overflow-hidden">
        <div className="story-light" aria-hidden />
        <div data-scene="story" data-words={JSON.stringify({ steps: steps.map((s) => s.title), cta })} className="story-view scene">
          {steps.map((s, i) => <Image key={s.title} src={`/scenes/story-${i}.webp`} alt="" fill sizes="100vw" className="scene-still object-contain object-right max-lg:object-cover max-lg:object-[72%_50%]" style={{ opacity: i === active ? undefined : 0 }} />)}
          <canvas className="absolute inset-0 h-full w-full" aria-hidden />
        </div>
        <div className="story-words above mx-auto w-full max-w-7xl px-4 md:px-6">
          <h2 id="story-title" className="display-lg max-w-[11ch] text-balance max-lg:max-w-none">{title}</h2>
          <ol className="story-steps">
            {steps.map((s, i) => (
              <li key={s.title} data-on={i === active} data-done={i < active} style={{ "--i": i } as React.CSSProperties} className="story-step">
                <button type="button" onClick={() => go(i)} aria-current={i === active ? "step" : undefined} className="story-name">{s.title}</button>
                <p className="story-text">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="story-now" aria-hidden><b>{steps[active].title}</b>{steps[active].text}</p>
        </div>
      </div>
    </section>
  );
}
