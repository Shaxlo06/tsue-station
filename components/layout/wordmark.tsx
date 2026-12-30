import Image from "next/image";
import { cn } from "@/lib/utils";

/** Rocket symbol (scripts/extract-logo.mjs; light version: scripts/make-light-logo.mjs) + typeset wordmark. */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className={cn("group/mark inline-flex select-none items-center gap-2.5", className)}>
      <Image src={light ? "/brand/logo-light.webp" : "/brand/logo-header.png"} alt="" width={48} height={48} className="h-10 w-10 transition-transform duration-500 group-hover/mark:-translate-y-0.5 group-hover/mark:translate-x-0.5 md:h-12 md:w-12" priority />
      <span className={cn("whitespace-nowrap font-display text-[1.6rem] font-black uppercase leading-none md:text-[1.9rem]", light ? "text-white" : "text-brand-deep")}>TSUE STATION</span>
    </span>
  );
}
