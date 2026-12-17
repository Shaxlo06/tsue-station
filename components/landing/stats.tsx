"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useI18n } from "@/components/providers/i18n-provider";
import { intlLocale } from "@/lib/i18n/config";

function CountUp({ value }: { value: number }) {
  const { locale } = useI18n();
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reduce || value === 0) return;
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 1200);
        setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, reduce]);
  return (
    <span ref={ref} aria-hidden>
      {new Intl.NumberFormat(intlLocale[locale]).format(reduce ? value : shown)}
    </span>
  );
}

export function Stats({ stats }: { stats: { startups: number; programs: number; mentors: number; partners: number } }) {
  const { t } = useI18n();
  const items = [
    [stats.startups, t("home.statsStartups")],
    [stats.programs, t("home.statsPrograms")],
    [stats.mentors, t("home.statsMentors")],
    [stats.partners, t("home.statsPartners")],
  ] as const;
  return (
    <section id="stats" className="border-b border-line bg-white" aria-label={t("home.statsNote")}>
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {items.map(([value, label], i) => (
            <div key={label} className={`py-10 md:py-14 ${i % 2 === 1 ? "pl-6 md:pl-10" : ""} ${i > 0 ? "lg:border-l lg:border-line lg:pl-10" : ""} ${i < 2 ? "border-b border-line lg:border-b-0" : ""}`}>
              <dt className="sr-only">{label}</dt>
              <dd>
                <span className="block font-[family-name:var(--font-display)] text-6xl font-semibold tracking-[-0.04em] text-brand md:text-7xl lg:text-8xl">
                  <CountUp value={value} />
                  <span className="sr-only">{value}</span>
                </span>
                <span className="mt-3 block text-sm font-medium text-muted md:text-base">{label}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="pb-6 text-xs text-muted">{t("home.statsNote")}</p>
      </div>
    </section>
  );
}
