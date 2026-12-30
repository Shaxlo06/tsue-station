"use client";

import { useEffect, useRef } from "react";

/**
 * Loads the WebGL globe when the page has finished loading and the device can carry it. Until then, and wherever it cannot
 * run (no GPU, reduced motion, data saver), the still picture of the same globe stays: the hero is never empty.
 */
export function HeroStage() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.closest<HTMLElement>("[data-hero]");
    const place = hero?.querySelector<HTMLElement>("[data-globe]");
    const root = document.documentElement;
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!canvas || !hero || !place || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The photograph follows the mouse a little, slower than the globe
    const photo = hero.querySelector<HTMLElement>("[data-parallax]");
    const onMove = (e: PointerEvent) => {
      if (photo && e.pointerType === "mouse" && root.dataset.motion !== "off") photo.style.translate = `${((0.5 - e.clientX / window.innerWidth) * 26).toFixed(1)}px ${((0.5 - e.clientY / window.innerHeight) * 16).toFixed(1)}px`;
    };
    hero.addEventListener("pointermove", onMove, { passive: true });
    const quit = () => hero.removeEventListener("pointermove", onMove);
    if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || device.hardwareConcurrency <= 2) return quit;

    let scene: import("./hero-scene").HeroScene | null = null;
    let gone = false, weak = false, visible = true, idle = 0, delay = 0;
    const sync = () => (visible && !document.hidden && root.dataset.motion !== "off" ? scene?.play() : scene?.pause());
    const onScroll = () => scene?.setScroll(Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight)));
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    const leave = () => {
      seen.disconnect();
      delete hero.dataset.live;
      scene?.dispose();
      scene = null;
    };
    const onWeak = () => {
      weak = true;
      leave();
    };
    const load = async () => {
      if (gone || weak || scene || root.dataset.motion === "off") return;
      try {
        const { createHeroScene } = await import("./hero-scene");
        const made = await createHeroScene(canvas, { small: window.innerWidth < 1024, place, onWeak });
        if (gone) return made.dispose();
        scene = made;
      } catch {
        return; // no usable GPU: the still picture stays
      }
      hero.dataset.live = "";
      seen.observe(hero);
      onScroll();
      sync();
    };
    // The headline finishes its entrance first; then the globe starts to turn
    const wait = () => {
      delay = window.setTimeout(() => {
        if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => void load(), { timeout: 1500 });
        else void load();
      }, 900);
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    const onSwitch = () => (scene ? sync() : void load());
    window.addEventListener("ts-motion", onSwitch);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", sync);
    return () => {
      gone = true;
      quit();
      window.clearTimeout(delay);
      window.cancelIdleCallback?.(idle);
      window.removeEventListener("load", wait);
      window.removeEventListener("ts-motion", onSwitch);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", sync);
      leave();
    };
  }, []);
  return <canvas ref={ref} className="hero-canvas pointer-events-none absolute inset-0 -z-10 h-full w-full" aria-hidden />;
}
