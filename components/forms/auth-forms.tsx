"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, resetPassword, signIn, signUp } from "@/app/actions/auth";
import { submitWithoutReset } from "@/components/forms/submit";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { localePath } from "@/lib/i18n/config";
import type { ActionResult } from "@/lib/actions";

function useFieldError(state: ActionResult<unknown> | null) {
  const { t } = useI18n();
  return (name: string) => (state && !state.ok && state.fieldErrors?.[name] ? t(state.fieldErrors[name]) : undefined);
}

function Status({ state }: { state: ActionResult<unknown> | null }) {
  const { t } = useI18n();
  if (!state) return null;
  return (
    <p role="status" className={state.ok ? "rounded-lg bg-tint px-3 py-2 text-sm text-brand" : "rounded-lg bg-[#fdecea] px-3 py-2 text-sm text-danger"}>
      {state.ok ? (state.message ? t(state.message) : "") : t(state.error)}
    </p>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState(signIn, null);
  const fe = useFieldError(state);
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label={t("forms.email")} htmlFor="email" error={fe("email")}>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t("forms.password")} htmlFor="password" error={fe("password")}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href={localePath(locale, "/forgot-password")} className="text-sm text-brand hover:underline">{t("auth.forgot")}</Link>
      </div>
      <Status state={state} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? t("common.loading") : t("auth.loginTitle")}</Button>
    </form>
  );
}

export function RegisterForm() {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState(signUp, null);
  const fe = useFieldError(state);
  if (state?.ok) return <Status state={state} />;
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Field label={t("forms.fullName")} htmlFor="full_name" error={fe("full_name")} required>
        <Input id="full_name" name="full_name" autoComplete="name" required />
      </Field>
      <Field label={t("forms.email")} htmlFor="email" error={fe("email")} required>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t("forms.password")} htmlFor="password" error={fe("password")} hint={t("validation.passwordWeak")} required>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label={t("forms.confirmPassword")} htmlFor="confirm" error={fe("confirm")} required>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox name="consent" className="mt-0.5" required />
        <span>{t("forms.privacyConsent")} — <Link href={localePath(locale, "/privacy")} className="underline" target="_blank">{t("nav.privacy")}</Link></span>
      </label>
      {fe("consent") ? <p className="text-xs text-danger">{fe("consent")}</p> : null}
      <Status state={state} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{t("auth.registerTitle")}</Button>
    </form>
  );
}

export function ForgotForm() {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  const fe = useFieldError(state);
  const demoLink = state?.ok ? state.data?.demoLink : undefined;
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Field label={t("forms.email")} htmlFor="email" error={fe("email")}>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Status state={state} />
      {demoLink ? <p className="break-all rounded-lg bg-amber-soft p-3 text-xs">{t("auth.demoResetLink")} <a href={demoLink} className="underline">{demoLink}</a></p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{t("common.send")}</Button>
    </form>
  );
}

export function ResetForm({ token }: { token?: string }) {
  const { t, locale } = useI18n();
  const [state, action, pending] = useActionState(resetPassword, null);
  const fe = useFieldError(state);
  if (state?.ok) return (<div className="space-y-4"><Status state={state} /><Link href={localePath(locale, "/login")} className="text-brand underline">{t("auth.loginTitle")}</Link></div>);
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token ?? ""} />
      <Field label={t("forms.password")} htmlFor="password" error={fe("password")} hint={t("validation.passwordWeak")}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label={t("forms.confirmPassword")} htmlFor="confirm" error={fe("confirm")}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <Status state={state} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{t("common.save")}</Button>
    </form>
  );
}
