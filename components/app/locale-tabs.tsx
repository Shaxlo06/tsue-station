"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { localeCodes, localeNames, locales, type Locale } from "@/lib/i18n/config";

/**
 * One language at a time. Panels of the other languages stay in the form (hidden), so everything is saved together.
 * `filled` marks the languages that already have a translation.
 */
export function LocaleTabs({ children, filled, onChange, hint }: { children: (locale: Locale) => React.ReactNode; filled?: (locale: Locale) => boolean; onChange?: (locale: Locale) => void; hint?: boolean }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Locale>("uz");
  return (
    <>
      <LocaleTabList tab={tab} filled={filled} onChange={(l) => { setTab(l); onChange?.(l); }} />
      {hint ? <p className="text-xs text-muted">{t("admin.translationHint")}</p> : null}
      {locales.map((l) => <div key={l} hidden={tab !== l} className="space-y-3">{children(l)}</div>)}
    </>
  );
}

export function LocaleTabList({ tab, onChange, filled }: { tab: Locale; onChange: (locale: Locale) => void; filled?: (locale: Locale) => boolean }) {
  const { t } = useI18n();
  return (
    <div role="tablist" aria-label={t("nav.language")} className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-2xl border border-line p-1">
      {locales.map((l) => (
        <button key={l} type="button" role="tab" aria-selected={tab === l} aria-label={localeNames[l]} title={localeNames[l]} onClick={() => onChange(l)} className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold uppercase ${tab === l ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
          {localeCodes[l]}
          {filled?.(l) ? <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden /> : null}
        </button>
      ))}
    </div>
  );
}
