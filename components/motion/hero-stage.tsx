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
    let gone = false, weak = false, visible = true, idle = 0, delay = 0, rest = 0, shown = -1;
    const photo = hero.querySelector<HTMLElement>("[data-tower]");
    const orbits = hero.querySelectorAll<SVGSVGElement>(".hero-orbits svg");
    // Straight onto the photograph: a variable on the hero would restyle everything inside it on every frame
    const onTower = (m: number) => {
      if (!photo || Math.abs(m - shown) < 0.004) return;
      shown = m;
      photo.style.opacity = (m * 0.55).toFixed(3);
    };
    const leave = () => {
      window.clearTimeout(rest);
      seen.disconnect();
      delete hero.dataset.live;
      photo?.style.removeProperty("opacity");
      scene?.dispose();
      scene = null;
    };
    const onWeak = () => {
      weak = true;
      leave();
      if (root.dataset.motion !== "off") orbits.forEach((s) => s.unpauseAnimations());
    };
    const sync = () => (visible && !document.hidden && root.dataset.motion !== "off" ? scene?.play() : scene?.pause());
    const onScroll = () => scene?.setScroll(Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight)));
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    const load = async () => {
      if (gone || weak || scene || root.dataset.motion === "off") return;
      try {
        const { createHeroScene } = await import("./hero-scene");
        const made = await createHeroScene(canvas, { tower, small: window.innerWidth < 1024, onTower, onWeak });
        if (gone) return made.dispose();
        scene = made;
      } catch {
        return; // no usable GPU: the photograph stays
      }
      hero.dataset.live = "";
      rest = window.setTimeout(() => orbits.forEach((s) => s.pauseAnimations()), 1500); // faded out by now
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
      leave();
    };
  }, [tower]);
  return <canvas ref={ref} className="hero-canvas pointer-events-none absolute inset-0 -z-10 h-full w-full" aria-hidden />;
}
