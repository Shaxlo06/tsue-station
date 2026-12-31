"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Seconds a stage lasts, how long before its end the next object begins to form, and how long that takes. */
const STAGE = 5, LEAD = 1, MORPH = 3.4;

const CALM = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const media = window.matchMedia(CALM);
  media.addEventListener("change", cb);
  window.addEventListener("ts-motion", cb);
  return () => { media.removeEventListener("change", cb); window.removeEventListener("ts-motion", cb); };
};
const moves = () => !window.matchMedia(CALM).matches && document.documentElement.dataset.motion !== "off";

/** Text that is typed. All of it takes its place from the start, so nothing around it moves. */
function Typing({ text, run }: { text: string; run: boolean }) {
  const [n, setN] = useState(0);
  const letters = Array.from(text), done = n >= letters.length;
  useEffect(() => {
    if (!run || done) return;
    const id = window.setInterval(() => setN((v) => v + 1), 26);
    return () => window.clearInterval(id);
  }, [run, done]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{letters.slice(0, n).join("")}<span className="story-caret" data-done={done} /><span className="opacity-0">{letters.slice(n).join("")}</span></span>
    </>
  );
}

/**
 * From an idea to a real product: one 3D scene (components/world/story.ts) whose objects turn into one another by themselves,
 * five seconds each, round and round, while the section is in view. This component keeps the time; the scene and the
 * aircraft follow its position (0…5, where 5 is 0 again). Without scripts or with reduced motion it stands still, shows all
 * texts and a still of the chosen step.
 */
export function Story({ title, steps, cta, labels }: { title: string; steps: { title: string; text: string }[]; cta: string; labels: { pause: string; play: string } }) {
  const panel = useRef<HTMLDivElement>(null), player = useRef<{ go(i: number): void; play(on: boolean): void } | null>(null);
  const auto = useSyncExternalStore(subscribe, moves, () => false);
  const [active, setActive] = useState(0);
  const [turn, setTurn] = useState(0); // counts the changes, so that the same text can be typed again
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const count = steps.length;

  useEffect(() => {
    const el = panel.current!, view = el.querySelector<HTMLElement>("[data-scene]")!;
    let stage = 0, t = 0, on = true, position = 0, waited = 0, launched = false, visible = false, frame = 0, last = 0;
    let move: { from: number; by: number; t: number; time: number; soft: boolean } | null = null;

    const show = () => {
      window.dispatchEvent(new CustomEvent("ts-scene", { detail: { scene: "story", value: position } }));
      view.dataset.value = String(position); // for a 3D world that starts later
      const day = smooth(position, 1.3, 1.85) * (1 - smooth(position, count - 0.75, count - 0.2));
      el.style.setProperty("--day", day.toFixed(3));
      el.style.setProperty("--fill", clamp(t / STAGE).toFixed(4));
      if (el.dataset.day !== String(day > 0.5)) el.dataset.day = String(day > 0.5);
    };
    const enter = (i: number) => { stage = i; t = 0; launched = false; setActive(i); setTurn((v) => v + 1); };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now;
      // The first round begins when the 3D picture is there (or will not come)
      if (view.dataset.live === undefined && waited < 3.5) { waited += dt; return; }
      if (!on && !move) return;
      if (on) t += dt;
      if (on && !launched && t >= STAGE - LEAD) { launched = true; move = { from: position, by: stage + 1 - position, t: 0, time: MORPH, soft: false }; }
      if (move) {
        move.t += dt;
        const u = clamp(move.t / move.time), e = move.soft ? (1 - Math.cos(Math.PI * u)) / 2 : 1 - (1 - u) ** 2;
        position = (((move.from + move.by * e) % count) + count) % count;
        if (u === 1) { position = Math.round(position) % count; move = null; }
      }
      if (t >= STAGE) enter((stage + 1) % count);
      show();
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (auto && visible) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    const watch = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) setStarted(true); run(); }, { threshold: 0.35 });
    watch.observe(el);
    player.current = {
      go(i) {
        if (auto) {
          // The shorter way round
          let by = (((i - position) % count) + count) % count;
          if (by > count / 2) by -= count;
          move = { from: position, by, t: 0, time: 1.4 + Math.abs(by) * 0.75, soft: true };
        } else position = i;
        on = true;
        waited = 9;
        enter(i);
        setPlaying(true);
        show();
      },
      play(next) {
        on = next;
        // Already on the way to the next object: that is where it stops
        if (!on && launched) enter((stage + 1) % count);
        setPlaying(on);
        show();
      },
    };
    show();
    return () => { cancelAnimationFrame(frame); watch.disconnect(); player.current = null; };
  }, [auto, count]);

  const text = (i: number) => (auto && i === active ? <Typing key={turn} text={steps[i].text} run={started} /> : steps[i].text);

  return (
    <section data-story="" className="story relative" aria-labelledby="story-title">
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
              <li key={s.title} data-on={i === active} data-done={i < active} className="story-step">
                <button type="button" onClick={() => player.current?.go(i)} aria-current={i === active ? "step" : undefined} className="story-name">{s.title}</button>
                <p className="story-text">{text(i)}</p>
              </li>
            ))}
          </ol>
          <p className="story-now" aria-hidden><b>{steps[active].title}</b>{text(active)}</p>
        </div>
        {auto ? (
          <button type="button" onClick={() => player.current?.play(!playing)} aria-label={playing ? labels.pause : labels.play} title={playing ? labels.pause : labels.play} className="story-pause above">
            {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4 translate-x-px" aria-hidden />}
          </button>
        ) : null}
      </div>
    </section>
  );
}
