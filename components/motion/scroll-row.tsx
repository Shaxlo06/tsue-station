"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

/** Horizontally scrolling row with the round arrow buttons of stationf.co. */
export function ScrollRow({ children, label, className, onProgress }: { children: React.ReactNode; label: string; className?: string; onProgress?: (p: number) => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdge((e) => {
      const next = { start: el.scrollLeft < 4, end: el.scrollLeft > max - 4 };
      return e.start === next.start && e.end === next.end ? e : next;
    });
    onProgress?.(max > 0 ? Math.min(1, el.scrollLeft / max) : 0);
  }, [onProgress]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const size = new ResizeObserver(update);
    size.observe(el);
    return () => size.disconnect();
  }, [update]);
  const go = (dir: number) => ref.current?.scrollBy({ left: dir * Math.max(280, ref.current.clientWidth * 0.7), behavior: "smooth" });
  const btn = "grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-35 disabled:hover:border-line disabled:hover:text-ink";
  return (
    <div>
      <div ref={ref} role="region" aria-label={label} tabIndex={0} onScroll={update} className={cn("no-scrollbar overflow-x-auto overscroll-x-contain scroll-smooth", className)}>
        {children}
      </div>
      {edge.start && edge.end ? null : (
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" className={btn} onClick={() => go(-1)} disabled={edge.start} aria-label={t("common.scrollPrev")}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" className={btn} onClick={() => go(1)} disabled={edge.end} aria-label={t("common.scrollNext")}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
