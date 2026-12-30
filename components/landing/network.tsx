"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useCanvas, type Stage } from "@/components/motion/use-canvas";
import { cn } from "@/lib/utils";

export type NetworkNode = { key: string; title: string; text: string; href: string };

/** Resting places in % of the square stage; deliberately uneven, so it reads as an organism and not as a wheel. */
const SPOTS = [[45, 8], [81, 19], [91, 53], [74, 87], [36, 93], [9, 70], [14, 29]] as const;
const TOUR = 3600;
const blue = (a: number) => `rgba(0,93,181,${a.toFixed(3)})`;
const light = (a: number) => `rgba(37,137,255,${a.toFixed(3)})`;

/**
 * A living network: the startup in the middle beats and sends out waves, impulses run along curved connections, the nodes
 * float and lean towards the cursor. It tours the nodes on its own; pointing at or choosing one holds it for a while.
 */
export function EcosystemNetwork({ nodes, center, more, label }: { nodes: NetworkNode[]; center: string; more: string; label: string }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const release = useRef(0);
  const live = useRef({ glow: nodes.map(() => 0), shift: nodes.map(() => [0, 0]), mouse: null as [number, number] | null });

  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (box.current) io.observe(box.current);
    const timer = window.setInterval(() => {
      if (visible && !document.hidden && document.documentElement.dataset.motion !== "off") setActive((a) => (a + 1) % nodes.length);
    }, TOUR);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [held, nodes.length]);
  useEffect(() => () => window.clearTimeout(release.current), []);

  const pick = (i: number) => {
    window.clearTimeout(release.current);
    setHeld(true);
    setActive(i);
  };
  const letGo = () => {
    window.clearTimeout(release.current);
    release.current = window.setTimeout(() => setHeld(false), 5000);
  };

  const paint = useCallback(({ pen, w, time, dt, still }: Stage) => {
    const { glow, shift, mouse } = live.current;
    const u = w / 100, c = 50 * u, ease = Math.min(1, dt * 5);
    const buttons = box.current?.querySelectorAll<HTMLElement>("[data-node]");
    pen.lineCap = "round";

    // Waves of energy leaving the startup: uneven rings that calm down on their way out
    for (let k = 0; k < 4; k++) {
      const age = (time * 0.13 + k / 4) % 1, r = (13 + age * 36) * u;
      pen.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const q = r * (1 + 0.035 * (1 - age) * Math.sin(a * 5 + time * 1.4 + k) + 0.03 * Math.sin(a * 3 - time + k * 2));
        pen[i ? "lineTo" : "moveTo"](c + Math.cos(a) * q, c + Math.sin(a) * q);
      }
      pen.strokeStyle = light(0.5 * (1 - age) ** 1.5);
      pen.lineWidth = 1 + 1.4 * (1 - age);
      pen.stroke();
    }

    const at = SPOTS.map(([x, y], i) => {
      let dx = still ? 0 : Math.sin(time * 0.62 + i * 1.7) * 1.7 * u, dy = still ? 0 : Math.cos(time * 0.5 + i * 2.3) * 1.9 * u;
      if (mouse) {
        const mx = mouse[0] - x * u, my = mouse[1] - y * u, pull = Math.exp(-(mx * mx + my * my) / (420 * u * u));
        dx += mx * 0.3 * pull;
        dy += my * 0.3 * pull;
      }
      const s = shift[i];
      s[0] += (dx - s[0]) * ease;
      s[1] += (dy - s[1]) * ease;
      glow[i] += ((i === active ? 1 : 0) - glow[i]) * Math.min(1, dt * 3.2);
      if (buttons?.[i]) buttons[i].style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;
      return [x * u + s[0], y * u + s[1]];
    });

    // Neighbours
    at.forEach(([x, y], i) => {
      const [nx, ny] = at[(i + 1) % at.length], bend = 1.14 + 0.05 * Math.sin(time * 0.5 + i);
      const mx = c + ((x + nx) / 2 - c) * bend, my = c + ((y + ny) / 2 - c) * bend;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(mx, my, nx, ny);
      pen.strokeStyle = blue(0.26 + 0.3 * Math.max(glow[i], glow[(i + 1) % at.length]));
      pen.lineWidth = 1;
      pen.stroke();
    });

    // Connections with the startup
    at.forEach(([x, y], i) => {
      const g = glow[i], dx = x - c, dy = y - c, sway = (i % 2 ? 1 : -1) * (0.2 + 0.07 * Math.sin(time * 0.7 + i * 1.3));
      const qx = c + dx * 0.5 - dy * sway, qy = c + dy * 0.5 + dx * sway;
      const on = (t: number) => { const s = 1 - t; return [s * s * c + 2 * s * t * qx + t * t * x, s * s * c + 2 * s * t * qy + t * t * y]; };
      pen.beginPath();
      pen.moveTo(c, c);
      pen.quadraticCurveTo(qx, qy, x, y);
      pen.strokeStyle = blue(0.42);
      pen.lineWidth = 1.2;
      pen.stroke();
      if (g > 0.02) {
        pen.beginPath();
        for (let k = 0; k <= 24; k++) { const [px, py] = on((k / 24) * g); pen[k ? "lineTo" : "moveTo"](px, py); }
        pen.strokeStyle = light(0.16 * g);
        pen.lineWidth = 10;
        pen.stroke();
        pen.strokeStyle = light(0.95 * g);
        pen.lineWidth = 2.4;
        pen.stroke();
      }
      const many = g > 0.4 ? 3 : 1;
      for (let n = 0; n < many; n++) {
        const run = (time * (0.16 + 0.2 * g) + i * 0.29 + n / many) % 1, t = i % 2 && g < 0.4 ? 1 - run : run;
        for (let k = 0; k < 7; k++) {
          const [px, py] = on(Math.min(1, Math.max(0, t - k * 0.016 * (i % 2 && g < 0.4 ? -1 : 1))));
          pen.beginPath();
          pen.arc(px, py, (2.1 + 1.5 * g) * (1 - k / 8), 0, 7);
          pen.fillStyle = light((0.75 + 0.25 * g) * (1 - k / 7) ** 2 * Math.sin(Math.PI * run));
          pen.fill();
        }
      }
      if (g > 0.05) for (let k = 0; k < 2; k++) {
        const age = (time * 0.55 + k / 2) % 1;
        pen.beginPath();
        pen.ellipse(x, y, (9 + 7 * age) * u, (4.6 + 6 * age) * u, 0, 0, 7);
        pen.strokeStyle = light(0.5 * g * (1 - age));
        pen.lineWidth = 1.5;
        pen.stroke();
      }
    });

    // The core beats like a cell
    const beat = 1 + 0.035 * Math.sin(time * 2.1) ** 3;
    for (const [size, a] of [[15.6, 0.14], [13, 1]]) {
      pen.beginPath();
      for (let i = 0; i <= 60; i++) {
        const v = (i / 60) * Math.PI * 2, r = size * u * beat * (1 + 0.035 * Math.sin(v * 3 + time * 1.1) + 0.025 * Math.sin(v * 4 - time * 0.8));
        pen[i ? "lineTo" : "moveTo"](c + Math.cos(v) * r, c + Math.sin(v) * r);
      }
      pen.fillStyle = a < 1 ? light(a) : "#003b81";
      pen.fill();
    }
  }, [active]);
  const canvas = useCanvas(paint);

  const node = nodes[active];
  return (
    <div className="grid items-center gap-6">
      <div
        ref={box}
        role="group"
        aria-label={label}
        className="relative mx-auto aspect-square w-full max-w-[540px]"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          live.current.mouse = [e.clientX - r.left, e.clientY - r.top];
        }}
        onPointerLeave={() => {
          live.current.mouse = null;
          letGo();
        }}
      >
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
        <div className="pointer-events-none absolute left-1/2 top-1/2 grid h-[24%] w-[24%] -translate-x-1/2 -translate-y-1/2 place-items-center text-center text-[13px] font-bold leading-tight text-white sm:text-base">{center}</div>
        {nodes.map((n, i) => (
          <button
            key={n.key}
            type="button"
            data-node=""
            aria-pressed={i === active}
            onClick={() => { pick(i); letGo(); }}
            onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}
            onFocus={() => pick(i)}
            onBlur={letGo}
            style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}
            className={cn(
              "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-3 py-2 text-[13px] font-bold transition-[background-color,color,border-color,scale] duration-500 sm:px-4 sm:text-sm",
              i === active ? "z-10 scale-110 border-brand bg-brand text-white" : "border-brand/20 bg-white text-brand-deep hover:border-brand",
            )}
          >
            {n.title}
          </button>
        ))}
      </div>
      <div className="mx-auto min-h-32 w-full max-w-[440px] border-l-2 border-electric pl-5" aria-live={held ? "polite" : "off"}>
        <div className="swap">
          <div key={node.key}>
            <h3 className="text-xl font-bold text-brand">{node.title}</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted md:text-base">{node.text}</p>
            <Link href={node.href} className="group mt-3 inline-flex items-center gap-2 text-sm font-bold text-brand">
              <span className="draw">{more}</span>
              <span className="sr-only"> — {node.title}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
