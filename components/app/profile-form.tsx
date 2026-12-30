"use client";

import { useActionState, useEffect, useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { submitWithoutReset } from "@/components/forms/submit";
import { useI18n } from "@/components/providers/i18n-provider";
import { Field, Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { createTelegramLinkCodeAction, updateProfileAction } from "@/app/actions/dashboard";
import { APPLICANT_CATEGORIES } from "@/lib/constants";
import { locales, localeNames } from "@/lib/i18n/config";

type P = { full_name: string; phone: string; applicant_category: string; organization_name: string; faculty: string; department: string; position: string; locale: string };

export function ProfileForm({ profile, email }: { profile: P; email: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, action, pending] = useActionState(updateProfileAction, null);
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("dashboard.profileSaved"));
      router.refresh();
    } else toast.error(t(state.error));
  }, [state, t, router]);
  const fe = (n: string) => (state && !state.ok && state.fieldErrors?.[n] ? t(state.fieldErrors[n]) : undefined);
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="grid gap-4 sm:grid-cols-2">
      <Field label={t("forms.fullName")} htmlFor="p-name" required error={fe("full_name")}><Input id="p-name" name="full_name" defaultValue={profile.full_name} required /></Field>
      <Field label={t("forms.email")} htmlFor="p-email" hint={t("dashboard.emailFixed")}><Input id="p-email" value={email} disabled readOnly /></Field>
      <Field label={t("forms.phone")} htmlFor="p-phone" error={fe("phone")}><Input id="p-phone" name="phone" type="tel" defaultValue={profile.phone} /></Field>
      <Field label={t("apply.category")} htmlFor="p-cat"><Select id="p-cat" name="applicant_category" defaultValue={profile.applicant_category}><option value="">—</option>{APPLICANT_CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}</Select></Field>
      <Field label={t("forms.organization")} htmlFor="p-org"><Input id="p-org" name="organization_name" defaultValue={profile.organization_name} /></Field>
      <Field label={t("forms.faculty")} htmlFor="p-fac"><Input id="p-fac" name="faculty" defaultValue={profile.faculty} /></Field>
      <Field label={t("forms.department")} htmlFor="p-dep"><Input id="p-dep" name="department" defaultValue={profile.department} /></Field>
      <Field label={t("forms.position")} htmlFor="p-pos"><Input id="p-pos" name="position" defaultValue={profile.position} /></Field>
      <Field label={t("nav.language")} htmlFor="p-loc"><Select id="p-loc" name="locale" defaultValue={profile.locale}>{locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}</Select></Field>
      <div className="sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? t("common.saving") : t("common.save")}</Button></div>
    </form>
  );
}

export function TelegramLinkCard({ enabled, linked }: { enabled: boolean; linked: boolean }) {
  const { t } = useI18n();
  const [code, setCode] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (linked) return <p className="text-sm text-brand">{t("dashboard.telegramLinked")}</p>;
  if (!enabled) return <p className="text-sm text-muted">{t("dashboard.telegramSoon")}</p>;
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted">{t("dashboard.telegramHow")}</p>
      {code ? <p className="font-mono text-2xl tracking-[0.3em]">{code}</p> : null}
      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => start(async () => { const r = await createTelegramLinkCodeAction(); if (r.ok && r.data) setCode(r.data.code); else if (!r.ok) toast.error(t(r.error)); })}>{t("dashboard.telegramCode")}</Button>
    </div>
  );
}
