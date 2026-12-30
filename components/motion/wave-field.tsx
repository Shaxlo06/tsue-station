"use client";

import { useEffect, useRef } from "react";

/** Procedural lines, like a signal spreading: they swell around the cursor. Drawn only while on screen. */
export function WaveField({ className, color = "131,201,244" }: { className?: string; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, visible = false, x = -1, aim = -1, time = 4, last = 0;
    const paint = () => {
      pen.clearRect(0, 0, w, h);
      const lines = w < 700 ? 12 : 20, step = w < 700 ? 14 : 18;
      for (let i = 0; i < lines; i++) {
        const k = i / (lines - 1);
        pen.beginPath();
        for (let px = -step; px <= w + step; px += step) {
          const u = px / w;
          const swell = x < 0 ? 0 : Math.exp(-Math.pow((px - x) / (w * 0.13), 2)) * 26;
          const y = h * (0.3 + 0.62 * k) + Math.sin(u * 5 + time * 0.5 + k * 2.6) * 26 * (0.4 + k) + Math.sin(u * 11 - time * 0.33 + k * 5) * 9 - swell * Math.sin(k * 9 + time);
          if (px < 0) pen.moveTo(px, y);
          else pen.lineTo(px, y);
        }
        pen.strokeStyle = `rgba(${color},${(0.08 + 0.26 * Math.sin(k * Math.PI)).toFixed(3)})`;
        pen.stroke();
      }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      time += Math.min(0.05, (now - last) / 1000);
      last = now;
      if (aim >= 0) x = x < 0 ? aim : x + (aim - x) * 0.07;
      paint();
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (visible && !reduced && !document.hidden && root.dataset.motion !== "off") {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const size = new ResizeObserver(() => {
      const ratio = Math.min(1.5, window.devicePixelRatio);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    });
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    const onMove = (e: PointerEvent) => {
      if (visible && e.pointerType === "mouse") aim = e.clientX - canvas.getBoundingClientRect().left;
    };
    size.observe(canvas);
    seen.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("ts-motion", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("ts-motion", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [color]);
  return <canvas ref={ref} className={className} aria-hidden />;
}
