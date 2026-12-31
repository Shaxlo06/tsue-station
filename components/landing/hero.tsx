import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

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

/** Letters rise out of a mask one by one, and later a light runs over them. The aircraft reads their places (data-ch). */
function Letters({ text, from }: { text: string; from: number }) {
  let i = from;
  return text.split(" ").map((word, w) => (
    <span key={w}>
      {w ? " " : null}
      <span className="hero-word">
        {Array.from(word).map((ch, c) => <span key={c} data-ch="" className="hero-ch" style={{ "--i": i++ } as React.CSSProperties}>{ch}</span>)}
      </span>
    </span>
  ));
}

/**
 * The university behind, the headline in the middle, the aircraft of the logo around and between its letters
 * (components/world/aircraft.ts). The photograph is blurred beforehand (scripts/make-hero-photo.mjs) and moves like a slow
 * camera; photographs set by the administrator take its place with the same blur and blue veil.
 */
export function Hero({ content, imageAlt, primary, secondary, scrollLabel }: { content: HeroText; imageAlt: string; primary: Cta; secondary: Cta; scrollLabel: string }) {
  const { images } = content;
  return (
    <section data-hero="" data-loop="" className="hero on-dark relative grid place-items-center overflow-hidden text-white" aria-labelledby="hero-title">
      <div className="hero-photo">
        {images.length ? (
          <>
            {images.length > 1 ? <style>{slideCss(images.length)}</style> : null}
            {images.map((src, i) => (
              <div key={src} className="absolute inset-0" style={i ? { opacity: 0, animation: `hero-slide-${i} ${images.length * SLIDE}s linear infinite` } : undefined}>
                <Image src={src} alt={i ? "" : imageAlt} fill priority={i === 0} fetchPriority={i === 0 ? "high" : undefined} sizes="100vw" className="camera object-cover blur-[4px]" unoptimized={src.startsWith("/api/")} />
              </div>
            ))}
          </>
        ) : (
          <Image src="/images/tsue-building-soft.webp" alt={imageAlt} fill priority fetchPriority="high" sizes="100vw" className="camera object-cover object-[50%_18%]" />
        )}
      </div>
      <div className="hero-veil absolute inset-0" aria-hidden />
      <Image src="/scenes/aircraft-3d.webp" alt="" width={300} height={300} className="hero-still" />

      <div className="relative mx-auto w-full max-w-5xl px-4 pb-16 pt-24 text-center md:px-6 md:pb-20 md:pt-28">
        <h1 id="hero-title" className="display-xl uppercase">
          <span className="sr-only">{content.title1} {content.title2}</span>
          <span data-letters="" className="inline-block" aria-hidden>
            <span className="block"><Letters text={content.title1} from={0} /></span>
            <span className="hero-ink block"><Letters text={content.title2} from={content.title1.length} /></span>
          </span>
        </h1>
        <p className="above rise mx-auto mt-5 max-w-[38rem] text-[15px] leading-relaxed text-white/90 md:mt-6 md:text-[17px]" style={{ "--d": "620ms" } as React.CSSProperties}>{content.text}</p>
        <div className="above rise mt-7 flex flex-wrap justify-center gap-3" style={{ "--d": "760ms" } as React.CSSProperties}>
          <Link data-magnetic="" href={primary.href} className={buttonVariants({ variant: "white", size: "lg" })}>{primary.label}</Link>
          <Link data-magnetic="" href={secondary.href} className={buttonVariants({ variant: "outline-light", size: "lg" })}>{secondary.label}</Link>
        </div>
      </div>
      <a href="#intro" aria-label={scrollLabel} className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full p-2 transition-colors hover:text-accent">
        <ArrowDown className="nudge h-5 w-5" strokeWidth={1.5} aria-hidden />
      </a>
    </section>
  );
}
