"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/i18n-provider";
import { LOCALE_COOKIE, locales, localePath, stripLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ light, className }: { light?: boolean; className?: string }) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const base = stripLocale(pathname);
  return (
    <div role="group" aria-label={t("nav.language")} className={cn("flex items-center gap-0.5 text-xs font-semibold", className)}>
      {locales.map((l) => (
        <Link
          key={l}
          href={localePath(l, base)}
          hrefLang={l}
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => {
            document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
          className={cn(
            "rounded-full px-2 py-1 uppercase transition-colors",
            l === locale ? (light ? "bg-white/15 text-white" : "bg-ink text-white") : light ? "text-white/70 hover:text-white" : "text-muted hover:text-ink",
          )}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
