import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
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

/**
 * By default the TSUE tower rises out of a field of the corporate blue: the photograph is multiplied onto the
 * background, so its white sky becomes the blue itself. Photographs set by the administrator fill the whole hero.
 */
export function Hero({ content, imageAlt, primary, secondary, scrollLabel }: { content: HeroText; imageAlt: string; primary: Cta; secondary: Cta; scrollLabel: string }) {
  const { images } = content;
  const scene = "absolute bottom-0 left-1/2 aspect-[3/2] h-[56%] -translate-x-1/2 lg:left-auto lg:right-[-22%] lg:h-full lg:translate-x-0 xl:right-[-10%] 2xl:right-[-3%]";
  return (
    <section data-parallax="" data-loop="" className="on-dark relative isolate flex min-h-[max(640px,calc(100svh-4rem))] flex-col overflow-hidden bg-[linear-gradient(180deg,#003b81_0%,#0a4f9b_62%,#1c6fbe_100%)] text-white lg:min-h-[max(620px,calc(100svh-5rem))]" aria-labelledby="hero-title">
      {images.length ? (
        <div className="absolute inset-0 -z-10 bg-brand-deep">
          {images.length > 1 ? <style>{slideCss(images.length)}</style> : null}
          {images.map((src, i) => (
            <div key={src} className="absolute inset-0" style={i ? { opacity: 0, animation: `hero-slide-${i} ${images.length * SLIDE}s linear infinite` } : undefined}>
              <Image src={src} alt={i ? "" : imageAlt} fill priority={i === 0} sizes="100vw" className="drift object-cover" unoptimized={src.startsWith("/api/")} />
            </div>
          ))}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(6_36_81/0.82),rgb(6_36_81/0.35))]" />
        </div>
      ) : (
        <>
          <div className={cn(scene, "-z-10")} aria-hidden>
            <div data-depth="" style={{ "--depth": -16 } as React.CSSProperties}><TowerOrbits side="back" className="w-full" /></div>
          </div>
          <div className={cn(scene, "-z-10 mix-blend-multiply [mask-image:linear-gradient(90deg,transparent_2%,#000_30%,#000_72%,transparent_98%)]")}>
            <Image src="/images/tsue-building.webp" alt={imageAlt} fill priority sizes="(min-width: 1024px) 85vw, 140vw" className="drift origin-bottom object-cover brightness-[1.18] saturate-[0.85]" />
          </div>
          <div className={cn(scene, "-z-10")} aria-hidden>
            <div data-depth="" style={{ "--depth": 22 } as React.CSSProperties}><TowerOrbits side="front" className="w-full" /></div>
          </div>
        </>
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-10 pb-20 md:px-6 md:pt-14 lg:justify-center lg:py-20">
        <h1 id="hero-title" className="display-xl max-w-[9.5em]">
          <span className="line"><span>{content.title1}</span></span>
          <span className="line text-accent" style={{ "--d": "120ms" } as React.CSSProperties}><span>{content.title2}</span></span>
        </h1>
        <p className="rise mt-5 max-w-xl text-lg font-semibold leading-relaxed md:text-xl lg:mt-7" style={{ "--d": "300ms" } as React.CSSProperties}>{content.text}</p>
        <div className="rise mt-7 flex flex-wrap gap-3" style={{ "--d": "420ms" } as React.CSSProperties}>
          <Link data-magnetic="" href={primary.href} className={buttonVariants({ variant: "white", size: "lg" })}>{primary.label}</Link>
          <Link data-magnetic="" href={secondary.href} className={cn(buttonVariants({ variant: "outline-light", size: "lg" }), "bg-brand/40")}>{secondary.label}</Link>
        </div>
      </div>
      <a href="#intro" aria-label={scrollLabel} className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full p-2 hover:text-accent">
        <ArrowDown className="nudge h-6 w-6" aria-hidden />
      </a>
    </section>
  );
}
