"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import { Wordmark } from "./wordmark";
import { localePath } from "@/lib/i18n/config";

export function NotFoundView() {
  const { t, locale } = useI18n();
  return (
    <main id="main" className="grid min-h-screen place-items-center bg-brand-deep px-6 text-white on-dark">
      <div className="max-w-xl text-center">
        <Link href={localePath(locale, "/")} className="inline-block"><Wordmark tone="light" /></Link>
        <p className="mt-12 font-[family-name:var(--font-display)] text-[8rem] font-bold leading-none tracking-tighter text-lime">404</p>
        <h1 className="mt-4 text-3xl font-semibold">{t("common.notFoundTitle")}</h1>
        <p className="mt-3 text-white/70">{t("common.notFoundText")}</p>
        <Link href={localePath(locale, "/")} className={buttonVariants({ variant: "lime", size: "lg", className: "mt-8" })}>{t("common.goHome")}</Link>
      </div>
    </main>
  );
}

export function ErrorView({ reset }: { reset: () => void }) {
  const { t, locale } = useI18n();
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 py-32">
      <div className="max-w-lg text-center">
        <h1 className="text-3xl font-semibold">{t("common.errorTitle")}</h1>
        <p className="mt-3 text-muted">{t("common.errorText")}</p>
        <div className="mt-8 flex justify-center gap-3">
          <button type="button" onClick={reset} className={buttonVariants({})}>{t("common.retry")}</button>
          <Link href={localePath(locale, "/")} className={buttonVariants({ variant: "outline" })}>{t("common.goHome")}</Link>
        </div>
      </div>
    </div>
  );
}
