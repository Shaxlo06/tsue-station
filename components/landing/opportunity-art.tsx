"use client"; // only so that the drawings are not sent a second time in the server payload

import type { Opportunity } from "@/lib/constants";

/**
 * Six drawings for the opportunities, each with its own idea of movement. Pure SVG; the keyframes are under "opportunities"
 * in globals.css. They are decoration: the card's text says everything.
 */
const NAVY = "#062451", BRAND = "#003b81", BRIGHT = "#005db5", ELECTRIC = "#2589ff", ICE = "#83c9f4", PALE = "#d5e8f9";
const wait = (s: number) => ({ animationDelay: `${s}s` });
const Frame = ({ w, h, children }: { w: number; h: number; children: React.ReactNode }) => (
  <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full overflow-visible" fill="none" aria-hidden>{children}</svg>
);

/** An expert speaks, the founder takes it in: knowledge travels along the waves and lights up on the other side. */
function Mentorship() {
  const person = (x: number, y: number, k: number, fill: string) => (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-44 62C-44 22-24 8 0 8S44 22 44 62Z" fill={fill} />
      <circle cy="-20" r="23" fill={fill} />
    </g>
  );
  const talk = ["M150 92C215 40 300 44 372 96", "M154 116C225 88 300 92 368 118", "M150 140C220 146 300 146 372 140"];
  return (
    <Frame w={520} h={230}>
      {[40, 66, 92, 118].map((r, i) => <path key={r} d={`M${112 + r * 0.72} ${112 - r * 0.7}A${r} ${r} 0 0 1 ${112 + r * 0.72} ${112 + r * 0.7}`} stroke={ELECTRIC} strokeWidth="2.5" strokeLinecap="round" className="art-voice" style={wait(i * 0.28)} />)}
      {talk.map((d, i) => (
        <g key={d}>
          <path d={d} stroke={PALE} strokeWidth="2" />
          <path d={d} pathLength={100} stroke={BRIGHT} strokeWidth="4" strokeLinecap="round" strokeDasharray="9 91" className="art-run" style={{ ...wait(-i * 0.9), animationDuration: `${2.8 + i * 0.5}s` }} />
        </g>
      ))}
      {person(92, 138, 1.25, BRAND)}
      {person(420, 146, 1.05, ICE)}
      {[[388, 60], [420, 42], [452, 60], [404, 84], [436, 84]].map(([x, y], i) => <g key={x}><path d={`M${x} ${y}L420 66`} stroke={BRIGHT} strokeOpacity="0.4" strokeWidth="1.5" /><circle cx={x} cy={y} r="5.5" fill={ELECTRIC} className="art-spark" style={wait(i * 0.4)} /></g>)}
    </Frame>
  );
}

// ---- isometric helpers for the chip and the workspace
const iso = (x: number, y: number, z: number) => [(x - y) * 0.866, (x + y) * 0.5 - z];
const face = (points: number[][]) => points.map(([x, y, z]) => iso(x, y, z).map((v) => v.toFixed(1)).join(",")).join(" ");
function Block({ x, y, z = 0, w, d, h, top, left, right }: { x: number; y: number; z?: number; w: number; d: number; h: number; top: string; left: string; right: string }) {
  return (
    <>
      <polygon points={face([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={left} />
      <polygon points={face([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])} fill={right} />
      <polygon points={face([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={top} />
    </>
  );
}

/** A processor assembles itself in layers; signals run in and out along the tracks. */
function Technology() {
  const tracks = [22, 46, 70, 94, 118];
  return (
    <Frame w={360} h={230}>
      <g transform="translate(180 74)">
        <Block x={-10} y={-10} w={160} d={160} h={8} top="#0d4c92" left="#041b3f" right="#08336b" />
        {tracks.map((v, i) => {
          const a = [iso(-90, v, 0), iso(-10, v, 0)], b = [iso(v, -90, 0), iso(v, -10, 0)], c = [iso(150, v, 0), iso(240, v, 0)], e = [iso(v, 150, 0), iso(v, 240, 0)];
          return [a, b, c, e].map(([p, q], k) => (
            <g key={`${v}-${k}`}>
              <path d={`M${p}L${q}`} stroke={ICE} strokeOpacity="0.35" strokeWidth="2" />
              <path d={`M${p}L${q}`} pathLength={100} stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="14 86" className="art-run" style={{ ...wait(-(i * 0.7 + k * 0.45)), animationDuration: "2.4s" }} />
            </g>
          ));
        })}
        <g className="art-lift" style={{ "--rise": "-16px" } as React.CSSProperties}><Block x={18} y={18} z={12} w={104} d={104} h={9} top="#cfe6fa" left="#5b92c9" right="#83b7e4" /></g>
        <g className="art-lift" style={{ "--rise": "-36px" } as React.CSSProperties}>
          <Block x={36} y={36} z={25} w={68} d={68} h={12} top={ELECTRIC} left={BRAND} right={BRIGHT} />
          <polygon points={face([[52, 52, 37], [88, 52, 37], [88, 88, 37], [52, 88, 37]])} stroke="#fff" strokeWidth="2" className="art-spark" />
        </g>
      </g>
    </Frame>
  );
}

/** The curve climbs, the bars follow, and every peak opens a new market. */
function Business() {
  const bars = [34, 52, 46, 74, 92, 118];
  return (
    <Frame w={360} h={220}>
      {[40, 85, 130, 175].map((y) => <path key={y} d={`M20 ${y}H340`} stroke={PALE} strokeWidth="1.5" />)}
      {bars.map((h, i) => <rect key={i} x={34 + i * 50} y={196 - h} width="26" height={h} rx="4" fill={i === 5 ? BRIGHT : "#b9d9f5"} className="art-bar" style={wait(i * 0.16)} />)}
      <path d="M20 196H340" stroke={NAVY} strokeWidth="2" />
      <path d="M46 150C84 136 104 144 146 118S206 92 246 78 280 46 300 34" pathLength={1} stroke={ELECTRIC} strokeWidth="4" strokeLinecap="round" className="art-draw" />
      {[14, 26, 40].map((r, i) => <circle key={r} cx="302" cy="34" r={r} stroke={ELECTRIC} strokeWidth="2" className="art-market" style={wait(i * 0.5)} />)}
      <circle cx="302" cy="34" r="7" fill={NAVY} />
    </Frame>
  );
}

/** A small office that is awake: screens write, the lamp breathes, the fan turns, coffee steams. */
function Workspace() {
  const desk = (x: number, y: number, n: number) => (
    <g key={n}>
      <Block x={x} y={y} z={0} w={8} d={44} h={26} top="#b7d3ec" left="#7ea9d1" right="#9cc2e4" />
      <Block x={x + 74} y={y} z={0} w={8} d={44} h={26} top="#b7d3ec" left="#7ea9d1" right="#9cc2e4" />
      <Block x={x - 3} y={y - 3} z={26} w={88} d={50} h={5} top="#fff" left="#a9c9e6" right="#c7deF3" />
      <Block x={x + 22} y={y + 6} z={31} w={40} d={4} h={27} top={NAVY} left={BRAND} right={NAVY} />
      {[0, 1, 2].map((i) => { const a = iso(x + 27, y + 10.5, 51 - i * 7), b = iso(x + 27 + [28, 18, 24][i], y + 10.5, 51 - i * 7); return <path key={i} d={`M${a}L${b}`} pathLength={1} stroke={i === 1 ? ICE : "#fff"} strokeWidth="2.6" strokeLinecap="round" className="art-type" style={wait(n * 0.7 + i * 0.5)} />; })}
      <Block x={x + 28} y={y + 58} z={0} w={26} d={24} h={17} top={ELECTRIC} left={BRAND} right={BRIGHT} />
    </g>
  );
  const lamp = iso(120, 96, 128), pool = iso(120, 96, 0), cup = iso(96, 60, 38), fan = iso(6, 150, 92);
  return (
    <Frame w={560} h={250}>
      <g transform="translate(276 92)">
        <Block x={-20} y={-20} z={-8} w={290} d={240} h={8} top="#e6f1fb" left="#a9c9e6" right="#c3dcf2" />
        <polygon points={face([[-20, -20, 0], [270, -20, 0], [270, -20, 86], [-20, -20, 86]])} fill="#d3e6f7" />
        <polygon points={face([[-20, -20, 0], [-20, 220, 0], [-20, 220, 86], [-20, -20, 86]])} fill="#bcd8f0" />
        {[24, 100, 176].map((x, i) => <polygon key={x} points={face([[x, -19, 28], [x + 58, -19, 28], [x + 58, -19, 72], [x, -19, 72]])} fill="#fff" className="art-window" style={wait(i * 1.4)} />)}
        <ellipse cx={pool[0]} cy={pool[1]} rx="88" ry="46" fill={ICE} className="art-glow" />
        {desk(20, 26, 0)}
        {desk(150, 26, 1)}
        {desk(20, 128, 2)}
        {desk(150, 128, 3)}
        <g transform={`translate(${lamp[0]} ${lamp[1]})`}><g className="art-swing"><path d="M0-70V0" stroke={NAVY} strokeWidth="2" /><path d="M-20 10 0-6 20 10Z" fill={BRAND} /><ellipse cy="10" rx="20" ry="5" fill={ICE} /></g></g>
        <g transform={`translate(${cup[0]} ${cup[1]})`} stroke={BRIGHT} strokeWidth="1.8" strokeLinecap="round"><path d="M-3 0C-7-6 1-9-3-15" className="art-steam" /><path d="M4 0C0-6 8-9 4-15" className="art-steam" style={wait(0.8)} /></g>
        <g transform={`translate(${fan[0]} ${fan[1]})`}><circle r="17" fill="#fff" stroke={BRAND} strokeWidth="2" /><path d="M0 0V-11" stroke={NAVY} strokeWidth="2.5" strokeLinecap="round" className="art-hand" /><path d="M0 0H8" stroke={ELECTRIC} strokeWidth="2.5" strokeLinecap="round" /></g>
      </g>
    </Frame>
  );
}

/** One contact brings the next: the circle of acquaintances grows ring by ring. */
function Networking() {
  const near = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 - 1.2; return [190 + Math.cos(a) * 66, 116 + Math.sin(a) * 52]; });
  const far = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - 1; return [190 + Math.cos(a) * (142 + (i % 3) * 12), 116 + Math.sin(a) * (84 + (i % 2) * 16)]; });
  const f = (v: number[]) => v.map((x) => x.toFixed(1)).join(" ");
  return (
    <Frame w={380} h={232}>
      {far.map((p, i) => <path key={i} d={`M${f(near[Math.floor(i / 2)])}L${f(p)}`} pathLength={1} stroke={ICE} strokeOpacity="0.8" strokeWidth="1.8" className="art-link" style={wait(1.2 + i * 0.12)} />)}
      {near.map((p, i) => <path key={i} d={`M190 116L${f(p)}`} pathLength={1} stroke="#fff" strokeWidth="2.2" className="art-link" style={wait(i * 0.16)} />)}
      {far.map(([x, y], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><g className="art-pop" style={wait(1.5 + i * 0.12)}>{i % 3 ? <circle r="9" fill={ICE} /> : <rect x="-11" y="-11" width="22" height="22" rx="5" fill="#fff" />}{i % 3 ? null : <path d="M-5 6V-5H5V6M-2-1H2M-2 2H2" stroke={BRAND} strokeWidth="1.8" />}</g></g>
      ))}
      {[[190, 116, 26], ...near.map(([x, y]) => [x, y, 16])].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><g className={i ? "art-pop" : undefined} style={wait(0.3 + i * 0.16)}><circle r={r} fill={i ? ELECTRIC : "#fff"} /><circle cy={-r * 0.2} r={r * 0.29} fill={i ? "#fff" : BRAND} /><path d={`M${-r * 0.5} ${r * 0.58}C${-r * 0.5} ${r * 0.05} ${r * 0.5} ${r * 0.05} ${r * 0.5} ${r * 0.58}Z`} fill={i ? "#fff" : BRAND} /></g></g>
      ))}
    </Frame>
  );
}

/** Papers fall in order, the pitch slide turns up, and the numbers are signed off one by one. */
function Investment() {
  return (
    <Frame w={520} h={230}>
      {[2, 1, 0].map((i) => (
        <g key={i} className="art-paper" style={{ "--n": i } as React.CSSProperties}>
          <rect x={58 + i * 15} y={26 + i * 9} width="142" height="178" rx="9" fill="#fff" stroke={BRAND} strokeOpacity="0.35" strokeWidth="1.5" />
          {i ? null : (
            <>
              <path d="M78 54H150" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
              {[82, 110, 138, 166].map((y, k) => <g key={y}><circle cx="85" cy={y} r="8" fill={PALE} /><path d={`M81 ${y}l3 3.5 5.5-7`} pathLength={1} stroke={BRIGHT} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="art-check" style={wait(k * 0.55)} /><path d={`M104 ${y}H${[178, 160, 172, 150][k]}`} stroke="#c3dcf2" strokeWidth="5" strokeLinecap="round" /></g>)}
            </>
          )}
        </g>
      ))}
      <g className="art-slide">
        <rect x="252" y="40" width="222" height="136" rx="10" fill={NAVY} />
        <path d="M363 176V206M328 210H398" stroke={NAVY} strokeWidth="5" strokeLinecap="round" />
        <circle cx="306" cy="108" r="30" stroke="#1c4a86" strokeWidth="13" />
        <circle cx="306" cy="108" r="30" pathLength={100} stroke={ICE} strokeWidth="13" strokeDasharray="68 32" transform="rotate(-90 306 108)" className="art-share" />
        <path d="M358 142 386 118 408 126 450 78" pathLength={1} stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="art-draw" />
        <path d="M434 76H452V94" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M358 62H420" stroke={ELECTRIC} strokeWidth="6" strokeLinecap="round" />
      </g>
    </Frame>
  );
}

const ART: Record<Opportunity, () => React.ReactNode> = { mentorship: Mentorship, technology: Technology, business: Business, workspace: Workspace, networking: Networking, investment: Investment };

export function OpportunityArt({ kind }: { kind: Opportunity }) {
  const Art = ART[kind];
  return <Art />;
}
