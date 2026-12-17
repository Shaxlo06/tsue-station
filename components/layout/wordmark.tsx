import { cn } from "@/lib/utils";

/** Typographic TSUE STATION wordmark: a lime "platform" block + rail line motif (original identity). */
export function Wordmark({ className, tone = "dark", size = "md" }: { className?: string; tone?: "dark" | "light"; size?: "md" | "xl" }) {
  const xl = size === "xl";
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)} aria-label="TSUE STATION">
      <span aria-hidden className={cn("relative inline-block shrink-0 rounded-[3px] bg-lime", xl ? "h-14 w-14 md:h-24 md:w-24 rounded-md" : "h-6 w-6")}>
        <span className={cn("absolute inset-x-[22%] bottom-[24%] h-[12%] rounded-full bg-brand-deep")} />
        <span className={cn("absolute left-[22%] top-[22%] h-[30%] w-[12%] rounded-full bg-brand-deep")} />
      </span>
      <span
        className={cn(
          "font-[family-name:var(--font-display)] font-bold tracking-[-0.04em] leading-none",
          tone === "light" ? "text-white" : "text-ink",
          xl ? "text-[13vw] md:text-[10.5vw]" : "text-[1.15rem]",
        )}
      >
        TSUE<span className={cn("ml-[0.22em] font-medium", tone === "light" ? "text-lime" : "text-brand")}>STATION</span>
      </span>
    </span>
  );
}
