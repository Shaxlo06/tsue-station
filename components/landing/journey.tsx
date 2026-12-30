"use client";

import { useCallback, useRef } from "react";
import { ScrollRow } from "@/components/motion/scroll-row";
import { RocketGlyph } from "@/components/motion/orbits";

const STEP = 268;
const HEIGHT = 390;

/** The project's path drawn as a launch trajectory: every step stands higher, and the rocket follows the scroll. */
export function Journey({ steps, label }: { steps: { title: string; text: string }[]; label: string }) {
  const path = useRef<SVGPathElement>(null);
  const rocket = useRef<SVGGElement>(null);
  const n = steps.length;
  const width = STEP * n + 80;
  const y = (i: number) => HEIGHT - 190 - 150 * Math.pow(i / (n - 1), 1.35);
  const points = steps.map((_, i) => [24 + i * STEP, y(i)] as const);
  const d = points.slice(1).reduce((acc, [px, py], i) => {
    const [ax, ay] = points[i];
    return `${acc}C${ax + STEP / 2} ${ay} ${px - STEP / 2} ${py + (ay - py) * 0.25} ${px} ${py}`;
  }, `M${points[0][0]} ${points[0][1]}`);

  const onProgress = useCallback((p: number) => {
    const line = path.current;
    if (!line || !rocket.current) return;
    const length = line.getTotalLength();
    const at = length * (0.02 + 0.97 * p);
    const a = line.getPointAtLength(Math.max(0, at - 2));
    const b = line.getPointAtLength(at);
    rocket.current.setAttribute("transform", `translate(${b.x} ${b.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI}) scale(1.35)`);
  }, []);

  return (
    <ScrollRow label={label} onProgress={onProgress}>
      <div data-loop="" className="relative mx-auto max-w-none px-0" style={{ width, height: HEIGHT }}>
        <svg width={width} height={HEIGHT} className="absolute inset-0 overflow-visible" fill="none" aria-hidden>
          <path d={d} stroke="#003b81" strokeOpacity="0.15" strokeWidth="10" strokeLinecap="round" />
          <path ref={path} d={d} stroke="#005db5" strokeWidth="2" className="dash" />
          {points.map(([px, py], i) => <circle key={i} cx={px} cy={py} r="6" fill="#fff" stroke="#003b81" strokeWidth="2.5" />)}
          <g ref={rocket} transform={`translate(${points[0][0]} ${points[0][1]}) scale(1.35)`} className="[&_path:nth-child(2)]:fill-brand"><RocketGlyph /></g>
        </svg>
        <ol>
          {steps.map((s, i) => (
            <li key={s.title} className="absolute w-[228px]" style={{ left: points[i][0] - 6, top: points[i][1] + 26 }}>
              <span className="font-display text-5xl font-black leading-none text-brand" aria-hidden>{i + 1}</span>
              <h3 className="mt-1.5 text-lg font-bold leading-tight">{s.title}</h3>
              <p className="mt-1 text-base leading-snug text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </ScrollRow>
  );
}
