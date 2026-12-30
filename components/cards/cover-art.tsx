import Image from "next/image";
import { cn, initials } from "@/lib/utils";

const PALETTES = [
  ["bg-tint", "text-brand"],
  ["bg-off-white", "text-brand-deep"],
  ["bg-sky-soft", "text-brand-bright"],
  ["bg-brand", "text-accent"],
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/**
 * Cover image or, when none was uploaded, an abstract typographic tile.
 * The fallback is deliberately graphic so it can never be mistaken for a photograph of TDIU.
 */
export function CoverArt({ src, alt, label, className, sizes = "(min-width: 1024px) 33vw, 100vw", priority }: { src?: string | null; alt: string; label: string; className?: string; sizes?: string; priority?: boolean }) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-off-white", className)}>
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} unoptimized={src.startsWith("/api/")} />
      </div>
    );
  }
  const [bg, fg] = PALETTES[hash(label) % PALETTES.length];
  return (
    <div className={cn("relative overflow-hidden", bg, className)} role="img" aria-label={alt}>
      <div className="absolute inset-0 ts-pattern opacity-60" aria-hidden />
      <div className={cn("absolute bottom-0 right-5 translate-y-[18%] font-display text-[9rem] font-bold leading-none tracking-tighter opacity-25", fg)} aria-hidden>
        {(initials(label) || "T").slice(0, 1)}
      </div>
      <div className={cn("absolute left-5 top-5 h-3 w-3 rounded-full", fg.replace("text-", "bg-"))} aria-hidden />
    </div>
  );
}
