"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { submitWithoutReset } from "@/components/forms/submit";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions";

type FormAction<T = unknown> = (state: unknown, form: FormData) => Promise<ActionResult<T>>;

/** Server-action form that toasts the result and refreshes server data. */
export function AdminForm<T>({ action, children, className, reset = false, onDone }: { action: FormAction<T>; children: (s: { pending: boolean; fe: (n: string) => string | undefined }) => React.ReactNode; className?: string; reset?: boolean; onDone?: (data: T | undefined) => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      if (reset) ref.current?.reset();
      toast.success(state.message ? t(state.message) : t("admin.saved"));
      onDone?.(state.data as T | undefined);
      router.refresh();
    } else toast.error(t(state.error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const fe = (n: string) => (state && !state.ok && state.fieldErrors?.[n] ? t(state.fieldErrors[n]) : undefined);
  return (
    <form ref={ref} action={formAction} onSubmit={submitWithoutReset(formAction)} className={className}>
      {children({ pending, fe })}
    </form>
  );
}

export function StatusForm({ action, options }: { action: FormAction; options: string[] }) {
  const { t } = useI18n();
  if (!options.length) return <p className="text-sm text-muted">{t("admin.noTransitions")}</p>;
  return (
    <AdminForm action={action} className="space-y-3" reset>
      {({ pending }) => (
        <>
          <Field label={t("admin.newStatus")} htmlFor="st-status"><Select id="st-status" name="status" required>{options.map((s) => <option key={s} value={s}>{t(`appStatus.${s}`)}</option>)}</Select></Field>
          <Field label={t("admin.statusComment")} htmlFor="st-comment" hint={t("admin.statusCommentHint")}><Textarea id="st-comment" name="comment" rows={3} maxLength={2000} /></Field>
          <Button type="submit" size="sm" disabled={pending}>{t("admin.changeStatus")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function StageForm({ action, options, current }: { action: FormAction; options: string[]; current: string }) {
  const { t } = useI18n();
  return (
    <AdminForm action={action} className="flex flex-wrap items-end gap-2">
      {({ pending }) => (
        <>
          <Field label={t("admin.projectStage")} htmlFor="sg-stage" className="min-w-48 flex-1"><Select id="sg-stage" name="stage" defaultValue={current}>{options.map((s) => <option key={s} value={s}>{t(`stages.${s}`)}</option>)}</Select></Field>
          <Button type="submit" size="sm" disabled={pending}>{t("admin.changeStage")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function PickForm({ action, name, label, options, submit }: { action: FormAction; name: string; label: string; options: { id: string; label: string }[]; submit: string }) {
  const { t } = useI18n();
  if (!options.length) return <p className="text-sm text-muted">{t("admin.noCandidates")}</p>;
  return (
    <AdminForm action={action} className="flex flex-wrap items-end gap-2">
      {({ pending }) => (
        <>
          <Field label={label} htmlFor={`pick-${name}`} className="min-w-48 flex-1"><Select id={`pick-${name}`} name={name} required><option value="">—</option>{options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select></Field>
          <Button type="submit" size="sm" variant="outline" disabled={pending}>{submit}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function MilestoneForm({ action }: { action: FormAction }) {
  const { t } = useI18n();
  return (
    <AdminForm action={action} className="mt-3 flex flex-wrap items-end gap-2" reset>
      {({ pending }) => (
        <>
          <Field label={t("admin.milestoneTitle")} htmlFor="ms-title" className="min-w-48 flex-1"><Input id="ms-title" name="title" required minLength={2} /></Field>
          <Field label={t("dashboard.dueDate")} htmlFor="ms-due"><Input id="ms-due" name="due_date" type="date" /></Field>
          <Button type="submit" size="sm" variant="outline" disabled={pending}>+</Button>
        </>
      )}
    </AdminForm>
  );
}

export function PublicationForm({ action, project }: { action: FormAction; project: { name: string; slug: string; tagline: string; description: string; problem: string; solution: string; technology_direction: string; website: string; logo_url: string; achievements: string; public_team: string; is_published: boolean; is_featured: boolean } }) {
  const { t } = useI18n();
  return (
    <AdminForm action={action} className="space-y-3">
      {({ pending, fe }) => (
        <>
          <p className="rounded-lg bg-amber-soft p-3 text-xs">{t("admin.publicationHint")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("apply.projectName")} htmlFor="pb-name" error={fe("name")}><Input id="pb-name" name="name" defaultValue={project.name} required /></Field>
            <Field label="Slug" htmlFor="pb-slug" error={fe("slug")}><Input id="pb-slug" name="slug" defaultValue={project.slug} /></Field>
          </div>
          <Field label={t("admin.tagline")} htmlFor="pb-tag"><Input id="pb-tag" name="tagline" defaultValue={project.tagline} maxLength={300} /></Field>
          <Field label={t("admin.publicDescription")} htmlFor="pb-desc"><Textarea id="pb-desc" name="description" rows={4} defaultValue={project.description} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("pages.problem")} htmlFor="pb-prob"><Textarea id="pb-prob" name="problem" rows={3} defaultValue={project.problem} /></Field>
            <Field label={t("pages.solution")} htmlFor="pb-sol"><Textarea id="pb-sol" name="solution" rows={3} defaultValue={project.solution} /></Field>
            <Field label={t("pages.technology")} htmlFor="pb-tech"><Input id="pb-tech" name="technology_direction" defaultValue={project.technology_direction} /></Field>
            <Field label={t("common.website")} htmlFor="pb-web" error={fe("website")}><Input id="pb-web" name="website" type="url" defaultValue={project.website} /></Field>
            <Field label={t("admin.logoUrl")} htmlFor="pb-logo" error={fe("logo_url")}><Input id="pb-logo" name="logo_url" defaultValue={project.logo_url} /></Field>
          </div>
          <Field label={t("pages.achievements")} htmlFor="pb-ach" hint={t("admin.onePerLine")}><Textarea id="pb-ach" name="achievements" rows={3} defaultValue={project.achievements} /></Field>
          <Field label={t("pages.team")} htmlFor="pb-team" hint={t("admin.teamFormat")}><Textarea id="pb-team" name="public_team" rows={3} defaultValue={project.public_team} /></Field>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2"><Checkbox name="is_published" defaultChecked={project.is_published} />{t("admin.isPublished")}</label>
            <label className="flex items-center gap-2"><Checkbox name="is_featured" defaultChecked={project.is_featured} />{t("admin.isFeatured")}</label>
          </div>
          <Button type="submit" size="sm" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}
