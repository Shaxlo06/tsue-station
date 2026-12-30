"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type NetworkNode = { key: string; title: string; text: string; href: string };

/** Positions in % of the square stage; two rings around the startup in the middle. */
const SPOTS = [[50, 7], [86, 25], [93, 64], [67, 92], [30, 91], [7, 62], [15, 24]] as const;

/** Interactive map of who surrounds a startup. It tours the nodes on its own until the visitor takes over. */
export function EcosystemNetwork({ nodes, center, more, label }: { nodes: NetworkNode[]; center: string; more: string; label: string }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    const timer = window.setInterval(() => {
      if (visible && !document.hidden && document.documentElement.dataset.motion !== "off") setActive((a) => (a + 1) % nodes.length);
    }, 3200);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [held, nodes.length]);

  const node = nodes[active];
  const pick = (i: number) => {
    setHeld(true);
    setActive(i);
  };
  return (
    <div ref={ref} data-loop="" className="grid items-center gap-8 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-16">
      <div className="order-2 min-h-44 lg:order-1 lg:min-h-64" aria-live={held ? "polite" : "off"}>
        <div key={node.key} className="rise">
          <h3 className="display-lg text-brand">{node.title}</h3>
          <p className="mt-4 max-w-md text-xl leading-snug">{node.text}</p>
          <Link href={node.href} className="group mt-6 inline-flex items-center gap-2 font-bold uppercase text-brand">
            <span className="draw">{more}</span>
            <span className="sr-only"> — {node.title}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
      </div>
      <div role="group" aria-label={label} className="relative order-1 mx-auto aspect-square w-full max-w-[560px] lg:order-2">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" fill="none" aria-hidden>
          <circle cx="50" cy="50" r="43" stroke="#003b81" strokeOpacity="0.18" strokeWidth="0.3" />
          <g className="spin" style={{ "--spin-time": "90s" } as React.CSSProperties}>
            <circle cx="50" cy="50" r="27" stroke="#003b81" strokeOpacity="0.3" strokeWidth="0.3" strokeDasharray="1 2" />
            <circle cx="77" cy="50" r="0.9" fill="#005db5" />
            <circle cx="23" cy="50" r="0.6" fill="#83c9f4" />
          </g>
          {SPOTS.map(([x, y], i) => {
            const [nx, ny] = SPOTS[(i + 1) % SPOTS.length];
            const on = i === active;
            return (
              <g key={i}>
                <line x1={x} y1={y} x2={nx} y2={ny} stroke="#003b81" strokeOpacity="0.12" strokeWidth="0.25" />
                <line x1="50" y1="50" x2={x} y2={y} stroke={on ? "#005db5" : "#003b81"} strokeOpacity={on ? 1 : 0.22} strokeWidth={on ? 0.7 : 0.3} className="transition-all duration-500" />
                <circle r={on ? 1.3 : 0.7} fill={on ? "#005db5" : "#83c9f4"}>
                  <animateMotion dur={`${4 + (i % 3)}s`} repeatCount="indefinite" path={i % 2 ? `M${x} ${y}L50 50` : `M50 50L${x} ${y}`} />
                </circle>
              </g>
            );
          })}
        </svg>
        <div className="absolute left-1/2 top-1/2 grid h-[27%] w-[27%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand p-3 text-center font-display text-lg font-black uppercase leading-none text-white sm:text-2xl">{center}</div>
        {nodes.map((n, i) => (
          <button
            key={n.key}
            type="button"
            aria-pressed={i === active}
            onClick={() => pick(i)}
            onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}
            onFocus={() => pick(i)}
            style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}
            className={cn(
              "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-bold transition-all duration-300 sm:px-5 sm:py-2.5 sm:text-base",
              i === active ? "z-10 scale-110 border-brand bg-brand text-white" : "border-brand/25 bg-white text-brand-deep hover:border-brand",
            )}
          >
            {n.title}
          </button>
        ))}
      </div>
    </div>
  );
}
