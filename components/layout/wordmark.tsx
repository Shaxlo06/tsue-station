import Image from "next/image";
import { cn } from "@/lib/utils";

/** Rocket symbol (extracted from the original logo, see scripts/extract-logo.mjs) + typeset wordmark. */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex select-none items-center gap-2.5", className)}>
      <Image src="/brand/logo-header.png" alt="" width={44} height={44} className="h-10 w-10 md:h-11 md:w-11" priority />
      <span className={cn("whitespace-nowrap font-display text-[1.6rem] font-black uppercase leading-none md:text-[1.75rem]", tone === "light" ? "text-white" : "text-brand-deep")}>TSUE STATION</span>
    </span>
  );
}
