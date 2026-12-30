"use client";

import { ActionForm } from "@/components/forms/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import type { ActionResult } from "@/lib/actions";

export function CompetitionApplyForm({ action, categories, questions, defaults }: { action: (state: unknown, form: FormData) => Promise<ActionResult>; categories: string[]; questions: string[]; defaults: { name: string; phone: string } }) {
  const { t } = useI18n();
  return (
    <ActionForm action={action} className="space-y-4" resetOnSuccess={false}>
      {({ pending, fieldError: fe }) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("forms.fullName")} htmlFor="ca-name" required error={fe("full_name")}><Input id="ca-name" name="full_name" defaultValue={defaults.name} required autoComplete="name" /></Field>
            <Field label={t("forms.phone")} htmlFor="ca-phone" required error={fe("phone")}><Input id="ca-phone" name="phone" type="tel" defaultValue={defaults.phone} required autoComplete="tel" /></Field>
            <Field label={t("competition.project")} htmlFor="ca-project" required error={fe("project_name")}><Input id="ca-project" name="project_name" required maxLength={200} /></Field>
            <Field label={t("competition.team")} htmlFor="ca-team" error={fe("team_name")}><Input id="ca-team" name="team_name" maxLength={200} /></Field>
            {categories.length ? <Field label={t("common.category")} htmlFor="ca-cat" required error={fe("category")}><Select id="ca-cat" name="category" required defaultValue=""><option value="" disabled>—</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field> : null}
          </div>
          <Field label={t("competition.description")} htmlFor="ca-desc" required error={fe("description")}><Textarea id="ca-desc" name="description" rows={6} required minLength={20} maxLength={5000} /></Field>
          {questions.map((q, i) => <Field key={q} label={q} htmlFor={`ca-q${i}`} required error={fe(`answer_${i}`)}><Textarea id={`ca-q${i}`} name={`answer_${i}`} rows={3} required maxLength={3000} /></Field>)}
          <label className="flex items-start gap-2"><Checkbox name="consent" required className="mt-1" /><span>{t("forms.privacyConsent")}{fe("consent") ? <span className="block text-sm text-danger" role="alert">{fe("consent")}</span> : null}</span></label>
          <Button type="submit" size="lg" disabled={pending}>{pending ? t("common.submitting") : t("common.submit")}</Button>
        </>
      )}
    </ActionForm>
  );
}
