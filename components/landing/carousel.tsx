"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

/** Accessible scroll-snap carousel: native swipe on touch, prev/next buttons, keyboard scrollable. */
export function Carousel({ children, label, itemClassName }: { children: React.ReactNode; label: string; itemClassName?: string }) {
  const { t } = useI18n();
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    update();
    const el = track.current;
    el?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="mb-6 flex justify-end gap-2">
        <button type="button" onClick={() => scroll(-1)} disabled={edges.start} aria-label={t("common.previous")} className="grid h-11 w-11 place-items-center rounded-full border border-line transition-colors hover:border-ink disabled:opacity-30">
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" onClick={() => scroll(1)} disabled={edges.end} aria-label={t("common.next")} className="grid h-11 w-11 place-items-center rounded-full border border-line transition-colors hover:border-ink disabled:opacity-30">
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <ul ref={track} tabIndex={0} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-2 md:-mx-8 md:scroll-px-8 md:px-8">
        {Children.map(children, (child) => (
          <li className={cn("w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[31%]", itemClassName)}>{child}</li>
        ))}
      </ul>
    </div>
  );
}
