import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { HeroStage } from "@/components/motion/hero-stage";
import { TowerOrbits } from "@/components/motion/orbits";
import { cn } from "@/lib/utils";

type HeroText = { title1: string; title2: string; text: string; images: string[] };
type Cta = { href: string; label: string };

const SLIDE = 7; // seconds per photograph

/** Cross-fade for any number of photographs; the first one always stays underneath, so nothing ever flashes. */
function slideCss(n: number) {
  return Array.from({ length: n - 1 }, (_, k) => {
    const at = ((k + 1) / n) * 100;
    const fade = 100 / n / 5;
    return `@keyframes hero-slide-${k + 1}{0%,${(at - fade).toFixed(2)}%{opacity:0}${at.toFixed(2)}%,${(100 - fade).toFixed(2)}%{opacity:1}100%{opacity:0}}`;
  }).join("");
}

/** Every word rises out of its own mask; screen readers still get one plain sentence. */
function Words({ text, from }: { text: string; from: number }) {
  return text.split(" ").map((w, i) => (
    <span key={i} className="word"><span style={{ "--d": `${(from + i) * 90}ms` } as React.CSSProperties}>{w}</span>{" "}</span>
  ));
}

/**
 * The TSUE tower in a field of the corporate blue. The photograph is multiplied onto the background, so its white sky
 * becomes the blue itself; on capable devices the WebGL scene (components/motion/hero-scene.ts) takes over from it.
 * Photographs set by the administrator fill the whole hero, with the network and the rocket above them.
 */
export function Hero({ content, imageAlt, primary, secondary, scrollLabel }: { content: HeroText; imageAlt: string; primary: Cta; secondary: Cta; scrollLabel: string }) {
  const { images } = content;
  return (
    <section data-hero="" data-loop="" className="hero on-dark relative isolate flex min-h-[max(600px,calc(100svh-3.5rem))] flex-col overflow-hidden text-white lg:min-h-[max(600px,calc(100svh-4.25rem))]" aria-labelledby="hero-title">
      {images.length ? (
        <div className="absolute inset-0 -z-20 bg-brand-deep">
          {images.length > 1 ? <style>{slideCss(images.length)}</style> : null}
          {images.map((src, i) => (
            <div key={src} className="absolute inset-0" style={i ? { opacity: 0, animation: `hero-slide-${i} ${images.length * SLIDE}s linear infinite` } : undefined}>
              <Image src={src} alt={i ? "" : imageAlt} fill priority={i === 0} fetchPriority={i === 0 ? "high" : undefined} sizes="100vw" className="drift object-cover" unoptimized={src.startsWith("/api/")} />
            </div>
          ))}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(6_36_81/0.88),rgb(6_36_81/0.45))]" />
        </div>
      ) : (
        <>
          <div className="hero-light absolute inset-0 -z-20" aria-hidden><i /><i /><i /></div>
          <div className="hero-photo hero-orbits -z-10" aria-hidden><TowerOrbits side="back" className="w-full" /></div>
          <div className="hero-photo -z-10 mix-blend-multiply">
            <Image data-tower="" src="/images/tsue-building.webp" alt={imageAlt} fill priority fetchPriority="high" sizes="(min-width: 1024px) 85vw, 100vw" className="object-cover brightness-[1.18] saturate-[0.85] [mask-image:linear-gradient(90deg,transparent_2%,#000_30%,#000_72%,transparent_98%)]" />
          </div>
          <div className="hero-photo hero-orbits -z-10" aria-hidden><TowerOrbits side="front" className="w-full" /></div>
        </>
      )}
      <HeroStage tower={images.length ? null : "/images/tower-points.webp"} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-9 pb-20 md:px-6 md:pt-14 lg:justify-center lg:py-16">
        <h1 id="hero-title" className="display-xl max-w-[12em] uppercase">
          <span className="sr-only">{content.title1} {content.title2}</span>
          <span aria-hidden>
            <span className="block"><Words text={content.title1} from={0} /></span>
            <span className="hero-ink block"><Words text={content.title2} from={2} /></span>
          </span>
        </h1>
        <p className="rise mt-4 max-w-[30rem] text-[15px] leading-relaxed text-white/85 md:text-base lg:mt-6" style={{ "--d": "420ms" } as React.CSSProperties}>{content.text}</p>
        <div className="rise mt-6 flex flex-wrap gap-3 lg:mt-8" style={{ "--d": "540ms" } as React.CSSProperties}>
          <Link data-magnetic="" href={primary.href} className={buttonVariants({ variant: "white", size: "lg" })}>{primary.label}</Link>
          <Link data-magnetic="" href={secondary.href} className={cn(buttonVariants({ variant: "outline-light", size: "lg" }))}>{secondary.label}</Link>
        </div>
      </div>
      <a href="#intro" aria-label={scrollLabel} className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full p-2 transition-colors hover:text-accent">
        <ArrowDown className="nudge h-5 w-5" strokeWidth={1.5} aria-hidden />
      </a>
    </section>
  );
}
