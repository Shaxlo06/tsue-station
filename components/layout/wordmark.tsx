import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The TSUE STATION logo. Rocket: scripts/extract-logo.mjs and make-light-logo.mjs; lettering: scripts/make-wordmark.mjs,
 * cut from the original artwork. The rocket lifts off a little on hover. `landing`: large, as the place where the aircraft of the homepage comes to rest.
 */
export function Wordmark({ className, tone = "dark", landing }: { className?: string; tone?: "dark" | "light"; landing?: boolean }) {
  const light = tone === "light";
  if (landing) return (
    <span className={cn("inline-flex select-none items-center gap-3", className)}>
      <Image data-landing="" src="/brand/logo-light.webp" alt="" width={112} height={112} className="h-24 w-24 lg:h-28 lg:w-28" />
      <Image src="/brand/wordmark-light.webp" alt="TSUE STATION" width={330} height={123} sizes="150px" className="h-11 w-auto lg:h-12" />
    </span>
  );
  return (
    <span className={cn("group/mark inline-flex select-none items-center gap-2", className)}>
      <Image src={light ? "/brand/logo-light.webp" : "/brand/logo-header.png"} alt="" width={44} height={44} className="h-10 w-10 transition-transform duration-500 ease-[var(--ease)] group-hover/mark:-translate-y-1 group-hover/mark:translate-x-1 group-hover/mark:rotate-3 lg:h-11 lg:w-11" priority />
      <Image src={light ? "/brand/wordmark-light.webp" : "/brand/wordmark-navy.webp"} alt="TSUE STATION" width={330} height={123} sizes="100px" className="h-8 w-auto lg:h-[34px]" priority />
    </span>
  );
}
