"use client";

import { useEffect, useRef } from "react";

export type Stage = { pen: CanvasRenderingContext2D; w: number; h: number; time: number; dt: number; still: boolean };

/**
 * The loop shared by the 2D scenes: runs only while the canvas is on screen, the tab is visible and motion is on;
 * otherwise it paints one still frame. `paint` may change between renders without restarting the loop.
 */
export function useCanvas(paint: (stage: Stage) => void, start = 3) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  const redraw = useRef(() => {});
  useEffect(() => {
    latest.current = paint;
    redraw.current();
  }, [paint]);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = () => reduced || document.documentElement.dataset.motion === "off";
    const stage: Stage = { pen, w: 0, h: 0, time: start, dt: 0, still: still() };
    let raf = 0, last = 0, visible = false;
    const draw = () => {
      if (!stage.w) return;
      pen.clearRect(0, 0, stage.w, stage.h);
      latest.current(stage);
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      stage.dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stage.time += stage.dt;
      draw();
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      stage.still = still();
      if (visible && !stage.still && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else {
        stage.dt = 1; // settle at once
        draw();
      }
    };
    redraw.current = () => { if (!raf) { stage.dt = 1; draw(); } };
    const size = new ResizeObserver(() => {
      const ratio = Math.min(1.6, window.devicePixelRatio);
      stage.w = canvas.clientWidth;
      stage.h = canvas.clientHeight;
      canvas.width = Math.round(stage.w * ratio);
      canvas.height = Math.round(stage.h * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    }, { rootMargin: "60px" });
    size.observe(canvas);
    seen.observe(canvas);
    window.addEventListener("ts-motion", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      window.removeEventListener("ts-motion", sync);
      document.removeEventListener("visibilitychange", sync);
      redraw.current = () => {};
    };
  }, [start]);
  return ref;
}
