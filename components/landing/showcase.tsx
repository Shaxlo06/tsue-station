"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { StartupCardData } from "@/components/cards/startup-card";
import { cn, initials } from "@/lib/utils";

/**
 * Published startups on a turning stage: the chosen card stands in front and opens up, its neighbours wait in the depth.
 * Arrow buttons, arrow keys, a click on a neighbour or a swipe move it; on its own it moves only while nobody touches it.
 */
export function StartupShowcase({ items, labels }: { items: StartupCardData[]; labels: { previous: string; next: string; group: string; open: string } }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const n = items.length;
  const move = useCallback((by: number) => setActive((a) => (a + by + n) % n), [n]);

  useEffect(() => {
    if (held || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 });
    if (box.current) io.observe(box.current);
    const timer = window.setInterval(() => {
      if (visible && !document.hidden && document.documentElement.dataset.motion !== "off") move(1);
    }, 5200);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [held, move, n]);

  const lean = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !box.current) return;
    const r = box.current.getBoundingClientRect();
    box.current.style.setProperty("--lx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    box.current.style.setProperty("--ly", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  return (
    <div
      data-loop=""
      role="group"
      aria-label={labels.group}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => {
        setHeld(false);
        box.current?.style.setProperty("--lx", "0");
        box.current?.style.setProperty("--ly", "0");
      }}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
    >
      <div
        ref={box}
        className="deck"
        onPointerMove={lean}
        onPointerDown={(e) => (from.current = e.clientX)}
        onPointerUp={(e) => {
          const by = from.current === null ? 0 : e.clientX - from.current;
          from.current = null;
          if (Math.abs(by) > 45) move(by < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (from.current = null)}
      >
        <ul className="deck-stage">
          {items.map((s, i) => {
            let o = i - active;
            if (n > 2) o = ((o + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
            const front = o === 0;
            return (
              <li key={s.href ?? s.name} data-front={front} style={{ "--o": o, "--far": Math.abs(o), zIndex: 10 - Math.abs(o), visibility: Math.abs(o) > 2 ? "hidden" : undefined } as React.CSSProperties} className="deck-place">
                <div className="deck-float" style={{ animationDelay: `${-i * 1.7}s` }}>
                  <article className="deck-card" inert={!front}>
                    <div className="relative grid h-40 place-items-center overflow-hidden rounded-xl bg-tint">
                      <span className="deck-shine" aria-hidden />
                      {s.logo ? (
                        <Image src={s.logo} alt="" width={260} height={160} className="deck-logo h-auto max-h-24 w-auto max-w-[70%] object-contain" unoptimized={s.logo.startsWith("/api/")} draggable={false} />
                      ) : (
                        <span className="deck-logo text-5xl font-bold tracking-tight text-brand" aria-hidden>{initials(s.name) || "—"}</span>
                      )}
                      {s.badge ? <span className="absolute right-3 top-3 rounded-full bg-amber-soft px-2.5 py-0.5 text-xs text-[#7a4d00]">{s.badge}</span> : null}
                    </div>
                    <div className="px-1 pt-4">
                      {s.meta ? <p className="line-clamp-1 text-[13px] font-semibold text-brand-bright">{s.meta}</p> : null}
                      <h3 className="mt-0.5 break-words text-xl font-bold leading-snug text-ink">{s.name}</h3>
                      <div className="deck-more">
                        <div>
                          {s.text ? <p className="line-clamp-3 pt-2 text-[15px] leading-relaxed text-muted">{s.text}</p> : null}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-sm">
                            {s.stage ? <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">{s.stage}</span> : null}
                            {s.href ? <Link href={s.href} className="draw font-bold text-brand">{labels.open}<span className="sr-only"> — {s.name}</span></Link> : null}
                            {s.website ? (
                              <a href={s.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-brand">
                                <span className="draw">{s.websiteLabel}</span><span className="sr-only"> — {s.name}</span><ArrowUpRight className="h-4 w-4" aria-hidden />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                  {front ? null : <button type="button" tabIndex={-1} aria-hidden className="absolute inset-0 cursor-pointer" onClick={() => setActive(i)} />}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {n > 1 ? (
        <div className="mt-2 flex items-center justify-center gap-5">
          {([[-1, labels.previous, ArrowLeft], [1, labels.next, ArrowRight]] as const).map(([by, name, Icon]) => (
            <button key={by} type="button" onClick={() => move(by)} aria-label={name} className={cn("grid h-11 w-11 place-items-center rounded-full border border-brand/25 text-brand transition-colors hover:border-brand hover:bg-brand hover:text-white", by > 0 && "order-3")}>
              <Icon className="h-5 w-5" aria-hidden />
            </button>
          ))}
          <p className="min-w-14 text-center text-sm font-bold tabular-nums text-brand" aria-live="polite"><span>{active + 1}</span><span className="text-muted"> / {n}</span></p>
        </div>
      ) : null}
    </div>
  );
}
