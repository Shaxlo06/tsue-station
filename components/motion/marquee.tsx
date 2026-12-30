import { cn } from "@/lib/utils";

/** Endless row. The second copy only closes the loop, so assistive technology and the keyboard skip it. */
export function Marquee({ children, seconds = 60, reverse, hold, className, trackClassName }: { children: React.ReactNode; seconds?: number; reverse?: boolean; hold?: boolean; className?: string; trackClassName?: string }) {
  return (
    <div data-loop="" data-reverse={reverse ? "" : undefined} data-hold={hold ? "" : undefined} className={cn("marquee", className)} style={{ "--marquee-time": `${seconds}s` } as React.CSSProperties}>
      <div className={trackClassName}>{children}</div>
      <div className={trackClassName} aria-hidden="true" inert>
        {children}
      </div>
    </div>
  );
}
