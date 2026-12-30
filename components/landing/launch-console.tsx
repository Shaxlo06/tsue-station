"use client"; // only so that the drawing is not sent a second time in the server payload

/**
 * Shown while no startup is published: the layers a startup's card consists of come together on the launch pad, light up
 * and lift off. It names what a card will contain and shows no invented company.
 */
export function LaunchConsole({ labels }: { labels: [string, string, string, string] }) {
  const grid = Array.from({ length: 9 }, (_, i) => i * 40);
  return (
    <div data-loop="" className="console" aria-hidden>
      <div className="console-scene">
        <div className="console-plane console-pad">
          <svg viewBox="0 0 320 320" className="h-full w-full" fill="none">
            {grid.map((v) => <path key={v} d={`M${v} 0V320M0 ${v}H320`} stroke="#003b81" strokeOpacity="0.13" />)}
            {[52, 92, 132].map((r, i) => <circle key={r} cx="160" cy="160" r={r} stroke="#2589ff" strokeWidth="1.5" className="console-ring" style={{ animationDelay: `${i * 0.35}s` }} />)}
            <path d="M160 0V28M160 292V320M0 160H28M292 160H320" stroke="#003b81" strokeWidth="3" />
          </svg>
        </div>
        <div className="console-beam" />
        <div className="console-plane console-layer" style={{ "--k": 1 } as React.CSSProperties}>
          <svg viewBox="0 0 320 200" className="h-full w-full" fill="none"><rect x="1" y="1" width="318" height="198" rx="16" fill="#fff" stroke="#003b81" strokeOpacity="0.4" strokeWidth="1.5" /><path d="M20 164H300" stroke="#dbe6f2" strokeWidth="1.5" /><path d="M250 182H292M284 175 292 182 284 189" stroke="#005db5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <div className="console-plane console-layer" style={{ "--k": 2 } as React.CSSProperties}>
          <svg viewBox="0 0 320 200" className="h-full w-full" fill="none"><rect x="1" y="1" width="318" height="198" rx="16" fill="#83c9f4" fillOpacity="0.08" stroke="#83c9f4" strokeOpacity="0.7" /><g className="console-stage">{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={118 + i * 30} y="126" width="22" height="7" rx="3.5" fill="#2589ff" style={{ animationDelay: `${i * 0.22}s` }} />)}</g></svg>
        </div>
        <div className="console-plane console-layer" style={{ "--k": 3 } as React.CSSProperties}>
          <svg viewBox="0 0 320 200" className="h-full w-full" fill="none"><rect x="1" y="1" width="318" height="198" rx="16" fill="#83c9f4" fillOpacity="0.08" stroke="#83c9f4" strokeOpacity="0.7" /><path d="M118 50H262M118 74H214M118 96H286" pathLength="1" stroke="#062451" strokeWidth="9" strokeLinecap="round" className="console-write" /></svg>
        </div>
        <div className="console-plane console-layer" style={{ "--k": 4 } as React.CSSProperties}>
          <svg viewBox="0 0 320 200" className="h-full w-full" fill="none"><rect x="1" y="1" width="318" height="198" rx="16" fill="#83c9f4" fillOpacity="0.08" stroke="#83c9f4" strokeOpacity="0.7" /><rect x="26" y="40" width="70" height="70" rx="16" fill="#003b81" /><path d="M44 88 61 58 78 88Z" stroke="#fff" strokeWidth="4" strokeLinejoin="round" className="console-mark" /></svg>
        </div>
      </div>
      <ol className="console-labels">{labels.map((l, i) => <li key={l} style={{ "--k": 4 - i } as React.CSSProperties}>{l}</li>)}</ol>
    </div>
  );
}
