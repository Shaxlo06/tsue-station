"use client";

import Link from "next/link";
import { localePath } from "@/lib/i18n/config";
import { ActionForm } from "@/components/forms/action-form";
import { subscribeNewsletter } from "@/app/actions/public";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const { t, locale } = useI18n();
  return (
    <ActionForm action={subscribeNewsletter} successClassName="text-accent" compact>
      {({ pending, fieldError }) => (
        <>
          <input type="hidden" name="locale" value={locale} />
          <div className="flex flex-col gap-3">
            <label htmlFor="newsletter-email" className="sr-only">
              {t("footer.newsletterPlaceholder")}
            </label>
            <input
              id="newsletter-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t("footer.newsletterPlaceholder")}
              aria-invalid={Boolean(fieldError("email"))}
              className="h-10 rounded-full border border-white/70 bg-transparent px-4 text-sm text-white placeholder:text-white/75 focus:border-accent focus:outline-none"
            />
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
              <span>
                {t("footer.consent")}
                <span className="mt-0.5 block text-white/75">
                  {t("footer.consentText")}
                  <Link href={localePath(locale, "/privacy")} className="underline underline-offset-2 hover:text-white">{t("nav.privacy")}</Link>
                </span>
              </span>
            </label>
            <Button type="submit" variant="white" className="h-10 w-full" disabled={pending}>
              {t("footer.subscribe")}
            </Button>
          </div>
        </>
      )}
    </ActionForm>
  );
}
