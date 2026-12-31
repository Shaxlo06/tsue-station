"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import type { Mode, Remote } from "@/components/campus/experience";
import { ZONES, type ZoneKey } from "@/components/campus/zones";

const Experience = dynamic(() => import("@/components/campus/experience"), { ssr: false });
export type CampusLabels = { title: string; hint: string; back: string; zones: Record<ZoneKey, string> };

/** Whatever goes wrong in the 3D view (no WebGL, a lost connection) must not take the page with it: the still stays. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
const drawable = () => { try { const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return Boolean(gl); } catch { return false; } };

/**
 * The virtual campus: a picture without words. Pointing at a place takes the camera there, a click goes in. What it says
 * to screen readers and the keyboard is in the list, which shows nothing. The still stays where WebGL cannot run.
 */
export function Campus({ labels }: { labels: CampusLabels }) {
  const root = useRef<HTMLDivElement>(null), remote = useRef<Remote | null>(null), last = useRef<HTMLButtonElement | null>(null), returning = useRef(false);
  const [state, setState] = useState<{ load: boolean; small: boolean; still: boolean }>({ load: false, small: false, still: false });
  const [live, setLive] = useState(false), [seen, setSeen] = useState(false), [mode, setMode] = useState<Mode>({ zone: null, tour: false });

  useEffect(() => {
    const el = root.current!, device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || device.hardwareConcurrency <= 2) return;
    // The campus is large: it waits until the visitor has started to move through the page
    let near = false, moved = window.scrollY > 40;
    let tried = false;
    const go = () => { if (!near || !moved || tried) return; tried = true; if (drawable()) setState((s) => (s.load ? s : { load: true, small: window.innerWidth < 768, still: window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off" })); };
    const close = new IntersectionObserver(([e]) => { near = e.isIntersecting; go(); }, { rootMargin: "70% 0px" }), view = new IntersectionObserver(([e]) => { setSeen(e.isIntersecting); if (!e.isIntersecting) remote.current?.leave(); });
    close.observe(el); view.observe(el);
    const onMove = () => { moved = true; go(); };
    window.addEventListener("scroll", onMove, { passive: true, once: true }); el.addEventListener("pointerenter", onMove, { once: true }); el.addEventListener("focusin", onMove, { once: true });
    return () => { close.disconnect(); view.disconnect(); window.removeEventListener("scroll", onMove); el.removeEventListener("pointerenter", onMove); el.removeEventListener("focusin", onMove); };
  }, []);

  const ready = useCallback(() => setLive(true), []), weak = useCallback(() => { setLive(false); setMode({ zone: null, tour: false }); setState((s) => ({ ...s, load: false })); }, []);
  const onMode = useCallback((m: Mode) => setMode(m), []), onRemote = useCallback((r: Remote) => { remote.current = r; }, []);
  const back = useCallback(() => { remote.current?.leave(); returning.current = true; last.current?.focus({ preventScroll: true }); returning.current = false; }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (!mode.tour) return;
    // The room fills the window; the aircraft goes behind the building (globals.css, "campus")
    html.dataset.tour = "";
    const r = root.current!.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - (window.innerHeight + 60) / 2, behavior: state.still ? "instant" : "smooth" });
    const onKey = (e: KeyboardEvent) => {
      const step = 0.22, act: Record<string, () => void> = { Escape: back, ArrowLeft: () => remote.current?.turn(-step, 0), ArrowRight: () => remote.current?.turn(step, 0), ArrowUp: () => remote.current?.turn(0, -step), ArrowDown: () => remote.current?.turn(0, step), "+": () => remote.current?.zoom(0.7), "=": () => remote.current?.zoom(0.7), "-": () => remote.current?.zoom(-0.7) };
      if (act[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); act[e.key](); }
    };
    window.addEventListener("keydown", onKey);
    return () => { delete html.dataset.tour; window.removeEventListener("keydown", onKey); };
  }, [mode.tour, back, state.still]);

  return (
    <div ref={root} data-campus="" data-live={live ? "" : undefined} data-inside={mode.tour ? "" : undefined} data-room={mode.zone && mode.zone !== "university" ? "" : undefined} className="campus">
      <h2 className="sr-only">{labels.title}</h2>
      <Image src="/scenes/campus.webp" alt="" fill sizes="100vw" className="campus-still object-cover object-[58%_50%]" />
      {state.load ? <div className="campus-view" data-lenis-prevent={mode.tour ? "" : undefined} aria-hidden><Guard onFail={weak}><Experience small={state.small} still={state.still} running={seen} onReady={ready} onWeak={weak} onMode={onMode} remote={onRemote} /></Guard></div> : null}
      {live ? (
        <>
          <p id="campus-hint" className="sr-only">{labels.hint}</p>
          <ul className="sr-only" aria-describedby="campus-hint">
            {ZONES.map((z) => (
              <li key={z.key}><button type="button" data-zone={z.key} aria-pressed={mode.tour && mode.zone === z.key} onFocus={(e) => { if (!returning.current && e.currentTarget.matches(":focus-visible")) remote.current?.hover(z.key); }} onBlur={() => remote.current?.hover(null)} onClick={(e) => { last.current = e.currentTarget; remote.current?.enter(z.key); }}>{labels.zones[z.key]}</button></li>
            ))}
          </ul>
          <p aria-live="polite" className="sr-only">{mode.tour && mode.zone ? labels.zones[mode.zone] : ""}</p>
          <button type="button" onClick={back} aria-label={labels.back} title={labels.back} className="campus-back" tabIndex={mode.tour ? 0 : -1} aria-hidden={!mode.tour}><ArrowLeft className="h-5 w-5" aria-hidden /></button>
        </>
      ) : null}
    </div>
  );
}
