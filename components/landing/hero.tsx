import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type HeroText = { title1: string; title2: string; text: string; imageUrl?: string | null };

/** Full-bleed photo hero with a condensed uppercase headline (stationf.co composition, TSUE colours). */
export function Hero({ content, imageAlt, primary, secondary }: { content: HeroText; imageAlt: string; primary: { href: string; label: string }; secondary: { href: string; label: string } }) {
  return (
    <section className="on-dark relative flex min-h-[620px] items-end overflow-hidden bg-brand-deep text-white md:min-h-[min(88svh,860px)]" aria-labelledby="hero-title">
      <Image src={content.imageUrl || "/images/tsue-building.webp"} alt={imageAlt} fill priority sizes="100vw" className="object-cover object-[50%_35%]" unoptimized={Boolean(content.imageUrl?.startsWith("/api/"))} />
      <div className="absolute inset-0 bg-brand-deep/70" aria-hidden />
      <div className="relative mx-auto w-full max-w-7xl px-4 pt-32 pb-16 md:px-6 md:pb-24">
        <h1 id="hero-title" className="display-xl max-w-4xl">
          {content.title1} <span className="text-accent">{content.title2}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg md:text-xl">{content.text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={primary.href} className={buttonVariants({ variant: "white", size: "lg" })}>
            {primary.label}
          </Link>
          <Link href={secondary.href} className={buttonVariants({ variant: "outline-light", size: "lg" })}>
            {secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
