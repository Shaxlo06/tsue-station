"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import { localePath } from "@/lib/i18n/config";

type HeroText = { label: string; title1: string; title2: string; text: string; imageUrl?: string | null };

/**
 * Editorial split hero. The supplied TDIU photo is low-resolution (547×365 source), so instead of a
 * full-bleed crop it is shown in a portrait frame at ~1:1 pixel density — the building stays sharp
 * and recognisable (no blur, no stretching).
 */
export function Hero({ content }: { content: HeroText }) {
  const { locale, t } = useI18n();
  const reduce = useReducedMotion();
  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const } });
  return (
    <section className="relative overflow-hidden bg-brand-deep text-white on-dark" aria-labelledby="hero-title">
      <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:80px_80px]" aria-hidden />
      <div className="relative mx-auto grid min-h-[88vh] max-w-[1320px] items-center gap-10 px-5 pt-28 pb-16 md:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pt-32 lg:pb-20">
        <div>
          <motion.p {...rise(0)} className="eyebrow mb-6 inline-flex items-center gap-2 text-lime">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden />
            {content.label}
          </motion.p>
          <motion.h1 {...rise(0.08)} id="hero-title" className="display-xl">
            {content.title1}
            <br />
            <span className="text-lime">{content.title2}</span>
          </motion.h1>
          <motion.p {...rise(0.18)} className="mt-8 max-w-xl text-lg leading-relaxed text-white/75 md:text-xl">
            {content.text}
          </motion.p>
          <motion.div {...rise(0.28)} className="mt-10 flex flex-wrap gap-3">
            <Link href={localePath(locale, "/apply")} className={buttonVariants({ variant: "lime", size: "lg" })}>
              {t("home.heroCta")} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href={localePath(locale, "/programs")} className={buttonVariants({ variant: "outline-light", size: "lg" })}>
              {t("home.heroCta2")}
            </Link>
          </motion.div>
        </div>
        <motion.figure {...(reduce ? {} : { initial: { opacity: 0, scale: 0.98 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.9, delay: 0.1 } })} className="relative mx-auto w-full max-w-[520px]">
          <div className="relative aspect-[4/5] max-h-[72vh] overflow-hidden rounded-[28px] ring-1 ring-white/10">
            <Image
              src={content.imageUrl || "/images/tsue-building.webp"}
              alt={t("home.heroCaption")}
              fill
              priority
              sizes="(min-width: 1024px) 520px, 90vw"
              className="object-cover object-[50%_40%]"
              unoptimized={Boolean(content.imageUrl?.startsWith("/api/"))}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-brand-deep/70 to-transparent" aria-hidden />
            <figcaption className="absolute bottom-4 left-5 right-5 text-xs text-white/85">{t("home.heroCaption")}</figcaption>
          </div>
          <div className="absolute -left-4 -top-4 h-16 w-16 rounded-xl bg-lime md:-left-8 md:-top-6 md:h-24 md:w-24" aria-hidden />
        </motion.figure>
      </div>
      <a href="#stats" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-white/60 hover:text-white md:flex">
        <span>{t("common.scroll")}</span>
        <ArrowDown className={reduce ? "h-4 w-4" : "h-4 w-4 animate-bounce"} aria-hidden />
      </a>
    </section>
  );
}
