"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

/** Interactive process timeline: horizontal (desktop) / vertical (mobile). Illustrative only. */
export function Lifecycle() {
  const { t } = useI18n();
  const steps = Array.from({ length: 10 }, (_, i) => ({ title: t(`lifecycle.s${i + 1}.title`), text: t(`lifecycle.s${i + 1}.text`) }));
  const [active, setActive] = useState(0);
  return (
    <div>
      {/* desktop */}
      <div className="hidden lg:block">
        <div role="tablist" aria-label={t("home.lifecycleTitle")} className="relative grid grid-cols-10">
          <div className="absolute left-0 right-0 top-[22px] h-px bg-white/20" aria-hidden />
          <div className="absolute left-0 top-[22px] h-px bg-lime transition-all duration-500" style={{ width: `${(active / 9) * 100}%` }} aria-hidden />
          {steps.map((s, i) => (
            <button
              key={s.title}
              role="tab"
              id={`lc-tab-${i}`}
              aria-selected={active === i}
              aria-controls="lc-panel"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              className="group relative flex flex-col items-start pr-3 text-left"
            >
              <span className={cn("relative z-10 grid h-11 w-11 place-items-center rounded-full border text-sm font-semibold transition-colors", i <= active ? "border-lime bg-lime text-brand-deep" : "border-white/30 bg-brand-deep text-white/70 group-hover:border-white")}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={cn("mt-4 text-sm font-medium leading-snug", i === active ? "text-white" : "text-white/60")}>{s.title}</span>
            </button>
          ))}
        </div>
        <div id="lc-panel" role="tabpanel" aria-labelledby={`lc-tab-${active}`} className="mt-12 grid grid-cols-[auto_1fr] items-baseline gap-8 border-t border-white/10 pt-10">
          <span className="font-[family-name:var(--font-display)] text-8xl font-semibold leading-none tracking-tighter text-lime">{String(active + 1).padStart(2, "0")}</span>
          <div>
            <h3 className="text-3xl font-semibold tracking-tight">{steps[active].title}</h3>
            <p className="mt-3 max-w-xl text-lg text-white/70">{steps[active].text}</p>
          </div>
        </div>
      </div>
      {/* mobile */}
      <ol className="relative space-y-6 border-l border-white/20 pl-8 lg:hidden">
        {steps.map((s, i) => (
          <li key={s.title} className="relative">
            <span className="absolute -left-[45px] grid h-7 w-7 place-items-center rounded-full bg-lime text-[11px] font-bold text-brand-deep">{i + 1}</span>
            <h3 className="font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-white/70">{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
