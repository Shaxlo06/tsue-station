"use client";

import { ActionForm } from "@/components/forms/action-form";
import { subscribeNewsletter } from "@/app/actions/public";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const { t, locale } = useI18n();
  return (
    <ActionForm action={subscribeNewsletter} successClassName="text-accent">
      {({ pending, fieldError }) => (
        <>
          <input type="hidden" name="locale" value={locale} />
          <div className="flex flex-col gap-2 sm:flex-row">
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
              className="h-11 flex-1 rounded-full border border-white/25 bg-white/5 px-5 text-sm text-white placeholder:text-white/50 focus:border-accent focus:outline-none"
            />
            <Button type="submit" variant="accent" className="h-11" disabled={pending}>
              {t("footer.subscribe")}
            </Button>
          </div>
          <p className="mt-2 text-xs text-white/50">{t("footer.newsletterConsent")}</p>
        </>
      )}
    </ActionForm>
  );
}
