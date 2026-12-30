import { cn } from "@/lib/utils";

/** Small rocket pointing along +x, so it follows a motion path with rotate="auto". */
export function RocketGlyph({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path d="M-34 0 -17 -4 -17 4Z" fill="#ffb454" />
      <path d="M-17 -5.5H6C15 -5.5 21 -2.5 24 0 21 2.5 15 5.5 6 5.5H-17Z" fill="#fff" />
      <path d="M-17 -5.5-23 -13H-14L-6 -5.5ZM-17 5.5-23 13H-14L-6 5.5Z" fill="#83c9f4" />
      <circle cx="7" cy="0" r="2.2" fill="#003b81" />
    </g>
  );
}

const ORBITS = [
  { cx: 625, cy: 270, rx: 345, ry: 80, tilt: -17, time: 22, rocket: true },
  { cx: 625, cy: 500, rx: 300, ry: 62, tilt: 13, time: 31, rocket: false },
];

/**
 * Orbits around the TSUE tower. Drawn twice: the "back" half lies under the photograph, the "front" half above it,
 * and the travelling bodies change layer half-way, so they really pass behind the building.
 */
export function TowerOrbits({ side, className }: { side: "front" | "back"; className?: string }) {
  const front = side === "front";
  return (
    <svg viewBox="0 0 1200 800" className={cn("overflow-visible", className)} fill="none" aria-hidden>
      {ORBITS.map((o) => {
        const half = front ? `M${o.rx} 0A${o.rx} ${o.ry} 0 0 1 ${-o.rx} 0` : `M${-o.rx} 0A${o.rx} ${o.ry} 0 0 1 ${o.rx} 0`;
        const full = `M${-o.rx} 0A${o.rx} ${o.ry} 0 0 1 ${o.rx} 0A${o.rx} ${o.ry} 0 0 1 ${-o.rx} 0`;
        return (
          <g key={o.cy} transform={`translate(${o.cx} ${o.cy}) rotate(${o.tilt})`}>
            <path d={half} stroke="#fff" strokeOpacity={front ? 0.75 : 0.45} strokeWidth={o.rocket ? 2 : 1.25} />
            <g>
              {o.rocket ? <RocketGlyph /> : <circle r="6" fill="#83c9f4" />}
              <animateMotion dur={`${o.time}s`} repeatCount="indefinite" path={full} rotate="auto" />
              <animate attributeName="opacity" dur={`${o.time}s`} repeatCount="indefinite" calcMode="discrete" keyTimes="0;0.5" values={front ? "0;1" : "1;0"} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
