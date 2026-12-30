"use client";

import { useEffect, useRef } from "react";

/**
 * Loads the WebGL scene when the page has finished loading and the device can carry it. Until then, and wherever it cannot
 * run (no GPU, reduced motion, data saver), the photograph with its SVG orbits underneath stays: the hero is never empty.
 */
export function HeroStage({ tower }: { tower: string | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.closest<HTMLElement>("[data-hero]");
    const root = document.documentElement;
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!canvas || !hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || device.hardwareConcurrency <= 2) return;

    let scene: import("./hero-scene").HeroScene | null = null;
    let gone = false, visible = true, idle = 0, delay = 0;
    const sync = () => (visible && !document.hidden && root.dataset.motion !== "off" ? scene?.play() : scene?.pause());
    const onScroll = () => scene?.setScroll(Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight)));
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    const load = async () => {
      if (gone || scene || root.dataset.motion === "off") return;
      try {
        const { createHeroScene } = await import("./hero-scene");
        const made = await createHeroScene(canvas, { tower, small: window.innerWidth < 1024, onTower: (m) => hero.style.setProperty("--tower", m.toFixed(3)) });
        if (gone) return made.dispose();
        scene = made;
      } catch {
        return; // no usable GPU: the photograph stays
      }
      hero.dataset.live = "";
      seen.observe(hero);
      onScroll();
      sync();
    };
    // The headline finishes its entrance first; then the photograph comes to life
    const wait = () => {
      delay = window.setTimeout(() => {
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => void load(), { timeout: 1500 });
        else void load();
      }, 1100);
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    const onSwitch = () => (scene ? sync() : void load());
    window.addEventListener("ts-motion", onSwitch);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", sync);
    return () => {
      gone = true;
      window.clearTimeout(delay);
      window.cancelIdleCallback?.(idle);
      window.removeEventListener("load", wait);
      window.removeEventListener("ts-motion", onSwitch);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", sync);
      seen.disconnect();
      delete hero.dataset.live;
      hero.style.removeProperty("--tower");
      scene?.dispose();
    };
  }, [tower]);
  return <canvas ref={ref} className="hero-canvas pointer-events-none absolute inset-0 -z-10 h-full w-full" aria-hidden />;
}
