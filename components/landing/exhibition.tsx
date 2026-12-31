"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { StartupCardData } from "@/components/cards/startup-card";
import { cn, initials } from "@/lib/utils";

export type ExhibitItem = StartupCardData & { cover: string | null };
/** Same-origin address of a picture, so WebGL may use it. */
const small = (src: string | null | undefined, w: number) => (!src ? null : src.startsWith("/") ? src : `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`);

/**
 * Published startups as a product exhibition: a turning floor on which each startup has its own stand with real devices
 * showing its own pictures, next to a list whose chosen entry opens up. Arrows, arrow keys, the list or a swipe turn it.
 */
export function Exhibition({ items, labels }: { items: ExhibitItem[]; labels: { previous: string; next: string; group: string; open: string } }) {
  const [active, setActive] = useState(0);
  const from = useRef<number | null>(null);
  const n = items.length, now = items[active];
  const move = (by: number) => setActive((a) => (a + by + n) % n);
  useEffect(() => { window.dispatchEvent(new CustomEvent("ts-scene", { detail: { scene: "exhibit", value: active } })); }, [active]);
  const exhibits = JSON.stringify(items.map((s) => ({ name: s.name, screen: small(s.cover, 828), logo: small(s.logo, 384) })));
  const face = now.cover ?? now.logo;

  return (
    <div role="group" aria-label={labels.group} className="grid items-center gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}>
      <div
        data-scene="exhibit"
        data-items={exhibits}
        data-value={active}
        className="scene relative aspect-[1.5] touch-pan-y overflow-hidden rounded-2xl"
        onPointerDown={(e) => (from.current = e.clientX)}
        onPointerUp={(e) => {
          const by = from.current === null ? 0 : e.clientX - from.current;
          from.current = null;
          if (Math.abs(by) > 45) move(by < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (from.current = null)}
      >
        <div className="scene-still absolute inset-0 grid place-items-center bg-tint">
          {face ? <Image src={face} alt="" width={640} height={420} className={cn("max-h-[72%] w-auto max-w-[78%] object-contain", now.cover && "rounded-xl")} unoptimized={face.startsWith("/api/")} /> : <span className="text-5xl font-semibold text-brand" aria-hidden>{initials(now.name) || "—"}</span>}
        </div>
        <canvas className="absolute inset-0 h-full w-full" aria-hidden />
        {n > 1 ? (
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-4">
            {([[-1, labels.previous, ArrowLeft], [1, labels.next, ArrowRight]] as const).map(([by, name, Icon]) => (
              <button key={by} type="button" onClick={() => move(by)} aria-label={name} className={cn("grid h-10 w-10 place-items-center rounded-full bg-white text-brand shadow-[0_6px_18px_-8px_rgb(6_36_81/0.5)] transition-colors hover:bg-brand hover:text-white", by > 0 && "order-3")}>
                <Icon className="h-5 w-5" aria-hidden />
              </button>
            ))}
            <p className="min-w-12 rounded-full bg-white px-3 py-1 text-center text-sm font-semibold tabular-nums text-brand" aria-live="polite">{active + 1} / {n}</p>
          </div>
        ) : null}
      </div>
      <ul className="above border-t border-line">
        {items.map((s, i) => {
          const on = i === active;
          return (
            <li key={s.href ?? s.name} data-on={on} className="exhibit-row border-b border-line">
              <div className="relative flex items-center gap-4 py-3">
                <span className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-white p-1.5">
                  {s.logo ? <Image src={s.logo} alt="" width={112} height={88} className="max-h-9 w-auto max-w-[3.25rem] object-contain" unoptimized={s.logo.startsWith("/api/")} /> : <span className="text-lg font-semibold text-brand" aria-hidden>{initials(s.name) || "—"}</span>}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold leading-snug text-ink">
                    <button type="button" aria-expanded={on} onClick={() => setActive(i)} className="break-words text-left after:absolute after:inset-0">{s.name}</button>
                  </h3>
                  {s.meta ? <p className="line-clamp-1 text-[13px] text-muted">{s.meta}</p> : null}
                </div>
                {s.badge ? <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-xs text-[#7a4d00]">{s.badge}</span> : null}
              </div>
              <div className="exhibit-more" inert={!on}>
                <div>
                  {s.text ? <p className="line-clamp-3 text-[15px] leading-relaxed text-muted">{s.text}</p> : null}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-4 pt-3 text-sm">
                    {s.stage ? <span className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand">{s.stage}</span> : null}
                    {s.href ? <Link href={s.href} className="draw font-semibold text-brand">{labels.open}<span className="sr-only"> — {s.name}</span></Link> : null}
                    {s.website ? (
                      <a href={s.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-brand">
                        <span className="draw">{s.websiteLabel}</span><span className="sr-only"> — {s.name}</span><ArrowUpRight className="h-4 w-4" aria-hidden />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
