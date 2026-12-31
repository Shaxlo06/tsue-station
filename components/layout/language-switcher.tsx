"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { LOCALE_COOKIE, htmlLang, localeNames, localePath, locales, stripLocale, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * The one language selector: a globe that opens the list of languages by their own names. Opens on hover (mouse), click,
 * Enter or the down arrow; the choice is kept in a cookie and the visitor stays on the same page.
 */
export function LanguageSwitcher({ light, className }: { light?: boolean; className?: string }) {
  const { locale, t } = useI18n();
  const pathname = usePathname(), router = useRouter(), id = useId();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Locale | null>(null);
  const box = useRef<HTMLDivElement>(null), timer = useRef(0);
  const base = stripLocale(pathname);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const links = () => [...(box.current?.querySelectorAll<HTMLElement>("[data-lang]") ?? [])];
  const later = (value: boolean, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(value), ms);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    if (!open) return void (setOpen(true), window.setTimeout(() => links()[locales.indexOf(locale)]?.focus(), 60));
    const all = links(), at = all.indexOf(document.activeElement as HTMLElement);
    all[e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (at + step! + all.length) % all.length]?.focus();
  };

  return (
    <div
      ref={box}
      className={cn("lang relative", className)}
      onKeyDown={onKey}
      onPointerEnter={(e) => e.pointerType === "mouse" && later(true, 90)}
      onPointerLeave={(e) => e.pointerType === "mouse" && later(false, 220)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      <button
        type="button"
        aria-label={`${t("nav.language")}: ${localeNames[locale]}`}
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={() => window.clearTimeout(timer.current)}
        onClick={() => setOpen((o) => !o)}
        className={cn("grid h-10 w-10 place-items-center rounded-full transition-colors", light ? "text-white hover:bg-white/12" : "text-brand hover:bg-tint")}
      >
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="12" cy="12" r="9.25" />
          <path d="M3.4 9h17.2M3.4 15h17.2" />
          <ellipse cx="12" cy="12" rx="4.2" ry="9.25" className="lang-meridian" />
          <ellipse cx="12" cy="12" rx="4.2" ry="9.25" className="lang-meridian lang-second" />
        </svg>
      </button>
      <div id={id} inert={!open} data-open={open} className="lang-menu">
        <ul className="w-52 rounded-xl bg-white p-1.5 text-ink shadow-[0_24px_48px_-18px_rgb(6_36_81/0.5)] ring-1 ring-line">
          {locales.map((l, i) => (
            <li key={l} style={{ "--i": i } as React.CSSProperties}>
              <Link
                href={localePath(l, base)}
                hrefLang={htmlLang[l]}
                lang={htmlLang[l]}
                prefetch={false}
                data-lang={l}
                data-picked={picked === l}
                aria-current={l === locale ? "true" : undefined}
                onClick={(e) => {
                  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
                  setPicked(l);
                  later(false, 160);
                  if (location.search && !e.metaKey && !e.ctrlKey) {
                    e.preventDefault(); // filters and the chosen application category stay
                    router.push(localePath(l, base) + location.search);
                  }
                }}
                className={cn("lang-item", l === "zh-Hans" && "lang-han", l === locale && "text-brand")}
              >
                {localeNames[l]}
                {l === locale || picked === l ? <Check className="lang-check h-4 w-4 text-brand" strokeWidth={2.5} aria-hidden /> : null}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
