"use client";

import { useEffect, useRef } from "react";
import type { World } from "./world";

let tooSlow = false; // for the rest of the visit

/**
 * The transparent layer over the page in which the aircraft flies (world.ts). WebGL starts after the page is up and only
 * where the device can carry it; otherwise the still pictures of the scenes stay and nothing is missing.
 */
export function WorldStage() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, root = document.documentElement;
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!canvas || tooSlow || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || device.hardwareConcurrency <= 2) return;

    const small = window.innerWidth < 768;
    let world: World | null = null, gone = false, busy = false, timer = 0, idle = 0;
    const sync = () => (!document.hidden && root.dataset.motion !== "off" ? world?.play() : world?.pause());
    const leave = () => {
      delete root.dataset.world;
      world?.dispose();
      world = null;
    };
    const load = async () => {
      if (gone || busy || world || tooSlow || root.dataset.motion === "off") return;
      busy = true;
      try {
        const { createWorld } = await import("./world");
        const made = await createWorld(canvas, { small, onWeak: () => { tooSlow = true; leave(); } });
        if (gone) return made.dispose();
        world = made;
        root.dataset.world = "";
        sync();
      } catch {
        tooSlow = true; // no usable GPU: the stills stay
      } finally {
        busy = false;
      }
    };
    // The headline comes first. On a phone the scenes wait for the first touch, or for a quiet moment.
    const soon = () => {
      window.clearTimeout(timer);
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => void load(), { timeout: 1200 });
      else void load();
    };
    const wait = () => (timer = window.setTimeout(soon, small ? 4000 : 700));
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    if (small) for (const e of ["scroll", "touchstart"]) window.addEventListener(e, soon, { once: true, passive: true });
    const onSwitch = () => {
      if (world) {
        if (root.dataset.motion === "off") delete root.dataset.world;
        else root.dataset.world = "";
        sync();
      } else void load();
    };
    window.addEventListener("ts-motion", onSwitch);
    document.addEventListener("visibilitychange", sync);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.cancelIdleCallback?.(idle);
      window.removeEventListener("load", wait);
      for (const e of ["scroll", "touchstart"]) window.removeEventListener(e, soon);
      window.removeEventListener("ts-motion", onSwitch);
      document.removeEventListener("visibilitychange", sync);
      leave();
    };
  }, []);
  return <canvas ref={ref} data-aircraft="" className="world pointer-events-none fixed left-0 top-0 z-40" aria-hidden />;
}
