"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { AdminForm } from "./admin-forms";
import { broadcastAction, saveCriterionAction, saveHeroAction, saveOpportunitiesAction, saveSettingsAction } from "@/app/actions/admin";
import { OPPORTUNITIES, ROLES } from "@/lib/constants";
import { locales } from "@/lib/i18n/config";

export function CriterionForm({ c }: { c?: { id: string; code: string; name: Record<string, string>; max_points: number; sort_order: number; is_active: boolean } }) {
  const { t } = useI18n();
  return (
    <AdminForm action={saveCriterionAction} className="grid items-end gap-2 md:grid-cols-[120px_1fr_1fr_1fr_80px_70px_auto_auto]" reset={!c}>
      {({ pending }) => (
        <>
          {c ? <input type="hidden" name="id" value={c.id} /> : null}
          <Field label="Code" htmlFor={`cc-${c?.id ?? "new"}`}><Input id={`cc-${c?.id ?? "new"}`} name="code" defaultValue={c?.code} required pattern="[a-z0-9_]{2,40}" /></Field>
          {locales.map((l) => <Field key={l} label={`${t("admin.criterionName")} (${l})`} htmlFor={`cn-${l}-${c?.id ?? "new"}`}><Input id={`cn-${l}-${c?.id ?? "new"}`} name={`name.${l}`} defaultValue={c?.name?.[l]} required={l === "uz"} /></Field>)}
          <Field label={t("admin.maxPoints")} htmlFor={`cm-${c?.id ?? "new"}`}><Input id={`cm-${c?.id ?? "new"}`} name="max_points" type="number" min={1} max={100} defaultValue={c?.max_points ?? 10} /></Field>
          <Field label="#" htmlFor={`co-${c?.id ?? "new"}`}><Input id={`co-${c?.id ?? "new"}`} name="sort_order" type="number" min={0} defaultValue={c?.sort_order ?? 100} /></Field>
          <label className="flex items-center gap-1 pb-3 text-xs"><Checkbox name="is_active" defaultChecked={c?.is_active ?? true} />{t("admin.active")}</label>
          <Button type="submit" size="sm" variant={c ? "outline" : "primary"} disabled={pending}>{c ? t("common.save") : t("common.create")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function BroadcastForm() {
  const { t } = useI18n();
  return (
    <AdminForm action={broadcastAction} className="space-y-3" reset>
      {({ pending, fe }) => (
        <>
          <Field label={t("admin.audience")} htmlFor="b-role"><Select id="b-role" name="role">{ROLES.map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</Select></Field>
          <Field label={t("admin.notificationTitle")} htmlFor="b-title" error={fe("title")}><Input id="b-title" name="title" required maxLength={200} /></Field>
          <Field label={t("forms.message")} htmlFor="b-body" error={fe("body")}><Textarea id="b-body" name="body" rows={4} required maxLength={2000} /></Field>
          <Field label={t("admin.linkPath")} htmlFor="b-link" error={fe("link")} hint="/dashboard/projects"><Input id="b-link" name="link" /></Field>
          <Button type="submit" disabled={pending}>{t("admin.sendNotification")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function SettingsForm({ group, fields, values }: { group: "contact" | "social" | "seo" | "uploads"; fields: { name: string; label: string; type?: string }[]; values: Record<string, string | number> }) {
  const { t } = useI18n();
  return (
    <AdminForm action={saveSettingsAction.bind(null, group)} className="space-y-3">
      {({ pending }) => (
        <>
          {fields.map((f) => (
            <Field key={f.name} label={f.label} htmlFor={`s-${group}-${f.name}`}>
              {f.type === "textarea" ? <Textarea id={`s-${group}-${f.name}`} name={f.name} rows={3} defaultValue={String(values[f.name] ?? "")} /> : <Input id={`s-${group}-${f.name}`} name={f.name} type={f.type ?? "text"} defaultValue={String(values[f.name] ?? "")} />}
            </Field>
          ))}
          <Button type="submit" size="sm" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function OpportunitiesForm({ values }: { values: Record<string, string> }) {
  const { t } = useI18n();
  return (
    <AdminForm action={saveOpportunitiesAction} className="space-y-3">
      {({ pending }) => (
        <>
          {OPPORTUNITIES.map((k) => (
            <Field key={k} label={t(`opportunities.${k}.title`)} htmlFor={`op-${k}`}>
              <Select id={`op-${k}`} name={k} defaultValue={values[k] ?? "planned"}>{(["available", "planned", "hidden"] as const).map((o) => <option key={o} value={o}>{t(`opportunities.${o}`)}</option>)}</Select>
            </Field>
          ))}
          <Button type="submit" size="sm" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function HeroForm({ content, status }: { content: { label?: Record<string, string>; title1?: Record<string, string>; title2?: Record<string, string>; text?: Record<string, string>; imageUrl?: string }; status: string }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<(typeof locales)[number]>("uz");
  return (
    <AdminForm action={saveHeroAction} className="space-y-4">
      {({ pending }) => (
        <>
          <p className="text-xs text-muted">{t("admin.heroHint")}</p>
          <div role="tablist" className="inline-flex rounded-full border border-line p-1">
            {locales.map((l) => <button key={l} type="button" role="tab" aria-selected={tab === l} onClick={() => setTab(l)} className={`rounded-full px-4 py-1 text-xs font-semibold uppercase ${tab === l ? "bg-ink text-white" : "text-muted"}`}>{l}</button>)}
          </div>
          {locales.map((l) => (
            <div key={l} hidden={tab !== l} className="space-y-3">
              <Field label={`${t("admin.heroLabel")} (${l})`} htmlFor={`h-l-${l}`}><Input id={`h-l-${l}`} name={`label.${l}`} defaultValue={content.label?.[l] ?? ""} /></Field>
              <Field label={`${t("admin.heroTitle")} 1 (${l})`} htmlFor={`h-t1-${l}`}><Input id={`h-t1-${l}`} name={`title1.${l}`} defaultValue={content.title1?.[l] ?? ""} /></Field>
              <Field label={`${t("admin.heroTitle")} 2 (${l})`} htmlFor={`h-t2-${l}`}><Input id={`h-t2-${l}`} name={`title2.${l}`} defaultValue={content.title2?.[l] ?? ""} /></Field>
              <Field label={`${t("admin.heroSubtitle")} (${l})`} htmlFor={`h-s-${l}`}><Textarea id={`h-s-${l}`} name={`text.${l}`} rows={3} defaultValue={content.text?.[l] ?? ""} /></Field>
            </div>
          ))}
          <Field label={t("admin.heroImage")} htmlFor="h-img" hint="/images/tsue-building.webp"><Input id="h-img" name="imageUrl" defaultValue={content.imageUrl ?? ""} /></Field>
          <Field label={t("common.status")} htmlFor="h-status"><Select id="h-status" name="status" defaultValue={status}><option value="draft">{t("contentStatus.draft")}</option><option value="published">{t("contentStatus.published")}</option></Select></Field>
          <Button type="submit" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}
