"use client";

import { ActionForm } from "./action-form";
import { registerForEvent, sendContactMessage } from "@/app/actions/public";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { localePath } from "@/lib/i18n/config";

function Consent({ error }: { error?: string }) {
  const { t, locale } = useI18n();
  return (
    <div>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox name="consent" required className="mt-0.5" />
        <span>
          {t("forms.privacyConsent")} (
          <Link href={localePath(locale, "/privacy")} className="underline" target="_blank">
            {t("nav.privacy")}
          </Link>
          )
        </span>
      </label>
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}

export function ContactForm() {
  const { t } = useI18n();
  return (
    <ActionForm action={sendContactMessage} className="space-y-4">
      {({ pending, fieldError }) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("forms.fullName")} htmlFor="c-name" required error={fieldError("name")}>
              <Input id="c-name" name="name" autoComplete="name" required aria-invalid={Boolean(fieldError("name"))} />
            </Field>
            <Field label={t("forms.email")} htmlFor="c-email" required error={fieldError("email")}>
              <Input id="c-email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(fieldError("email"))} />
            </Field>
          </div>
          <Field label={t("forms.subject")} htmlFor="c-subject">
            <Input id="c-subject" name="subject" />
          </Field>
          <Field label={t("forms.message")} htmlFor="c-message" required error={fieldError("message")}>
            <Textarea id="c-message" name="message" rows={6} required aria-invalid={Boolean(fieldError("message"))} />
          </Field>
          <Consent error={fieldError("consent")} />
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? t("common.submitting") : t("common.send")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

export function EventRegistrationForm({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  return (
    <ActionForm action={registerForEvent} className="space-y-4">
      {({ pending, fieldError }) => (
        <>
          <input type="hidden" name="eventId" value={eventId} />
          <Field label={t("forms.fullName")} htmlFor="r-name" required error={fieldError("full_name")}>
            <Input id="r-name" name="full_name" autoComplete="name" required />
          </Field>
          <Field label={t("forms.email")} htmlFor="r-email" required error={fieldError("email")}>
            <Input id="r-email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label={t("forms.phone")} htmlFor="r-phone">
            <Input id="r-phone" name="phone" type="tel" autoComplete="tel" />
          </Field>
          <Consent error={fieldError("consent")} />
          <Button type="submit" className="w-full" disabled={pending}>
            {t("common.register")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}
