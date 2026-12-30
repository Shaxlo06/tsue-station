"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { AdminForm } from "./admin-forms";
import { broadcastAction, saveCriterionAction, saveFooterAction, saveHeroAction, saveIntroAction, saveOpportunitiesAction, saveSettingsAction } from "@/app/actions/admin";
import { FOOTER_LINK_SLOTS, OPPORTUNITIES, ROLES } from "@/lib/constants";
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

type I18n = Record<string, string>;
type SectionField = { name: string; label: string; rows?: number };

/** Texts in three languages, photographs and the publication status of a homepage section. */
function SectionForm({ id, action, fields, values, images, status }: { id: string; action: typeof saveHeroAction; fields: SectionField[]; values: Record<string, I18n | undefined>; images: string[]; status: string }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<(typeof locales)[number]>("uz");
  return (
    <AdminForm action={action} className="space-y-4">
      {({ pending }) => (
        <>
          <p className="text-xs text-muted">{t("admin.heroHint")}</p>
          <div role="tablist" className="inline-flex rounded-full border border-line p-1">
            {locales.map((l) => <button key={l} type="button" role="tab" aria-selected={tab === l} onClick={() => setTab(l)} className={`rounded-full px-4 py-1 text-xs font-semibold uppercase ${tab === l ? "bg-ink text-white" : "text-muted"}`}>{l}</button>)}
          </div>
          {locales.map((l) => (
            <div key={l} hidden={tab !== l} className="space-y-3">
              {fields.map((f) => (
                <Field key={f.name} label={`${f.label} (${l})`} htmlFor={`${id}-${f.name}-${l}`}>
                  {f.rows ? <Textarea id={`${id}-${f.name}-${l}`} name={`${f.name}.${l}`} rows={f.rows} maxLength={1000} defaultValue={values[f.name]?.[l] ?? ""} /> : <Input id={`${id}-${f.name}-${l}`} name={`${f.name}.${l}`} maxLength={200} defaultValue={values[f.name]?.[l] ?? ""} />}
                </Field>
              ))}
            </div>
          ))}
          <Field label={t("admin.sectionImages")} htmlFor={`${id}-images`} hint={t("admin.sectionImagesHint")}><Textarea key={images.join()} id={`${id}-images`} name="images" rows={3} defaultValue={images.join("\n")} /></Field>
          <Field label={t("admin.newImage")} htmlFor={`${id}-file`} hint={t("admin.uploadHint")}><Input key={images.length} id={`${id}-file`} name="file" type="file" accept="image/png,image/jpeg,image/webp" /></Field>
          <Field label={t("common.status")} htmlFor={`${id}-status`}><Select id={`${id}-status`} name="status" defaultValue={status}><option value="draft">{t("contentStatus.draft")}</option><option value="published">{t("contentStatus.published")}</option></Select></Field>
          <Button type="submit" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function HeroForm({ content, status }: { content: { title1?: I18n; title2?: I18n; text?: I18n; imageUrl?: string; images?: string[] }; status: string }) {
  const { t } = useI18n();
  const { title1, title2, text } = content;
  return <SectionForm id="hero" action={saveHeroAction} status={status} values={{ title1, title2, text }} images={content.images ?? (content.imageUrl ? [content.imageUrl] : [])} fields={[{ name: "title1", label: `${t("admin.heroTitle")} 1` }, { name: "title2", label: `${t("admin.heroTitle")} 2` }, { name: "text", label: t("admin.heroSubtitle"), rows: 3 }]} />;
}

export function IntroForm({ content, status }: { content: { title?: I18n; text?: I18n; images?: string[] }; status: string }) {
  const { t } = useI18n();
  const { title, text } = content;
  return <SectionForm id="intro" action={saveIntroAction} status={status} values={{ title, text }} images={content.images ?? []} fields={[{ name: "title", label: t("admin.heroTitle") }, { name: "text", label: t("admin.sectionText"), rows: 4 }]} />;
}

export function FooterForm({ content }: { content: { text?: I18n; links?: { label: I18n; url: string }[] } }) {
  const { t } = useI18n();
  return (
    <AdminForm action={saveFooterAction} className="space-y-4">
      {({ pending }) => (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            {locales.map((l) => <Field key={l} label={`${t("admin.sectionText")} (${l})`} htmlFor={`ft-text-${l}`}><Textarea id={`ft-text-${l}`} name={`text.${l}`} rows={2} maxLength={1000} defaultValue={content.text?.[l] ?? ""} /></Field>)}
          </div>
          {Array.from({ length: FOOTER_LINK_SLOTS }, (_, i) => (
            <fieldset key={i} className="grid gap-2 border-t border-line pt-3 md:grid-cols-[1fr_1fr_1fr_1.5fr]">
              <legend className="sr-only">{`${t("admin.linkLabel")} ${i + 1}`}</legend>
              {locales.map((l) => <Field key={l} label={`${t("admin.linkLabel")} (${l})`} htmlFor={`ft-${i}-${l}`}><Input id={`ft-${i}-${l}`} name={`link${i}.${l}`} maxLength={80} defaultValue={content.links?.[i]?.label[l] ?? ""} /></Field>)}
              <Field label={t("admin.linkUrl")} htmlFor={`ft-${i}-url`}><Input id={`ft-${i}-url`} name={`link${i}.url`} maxLength={500} defaultValue={content.links?.[i]?.url ?? ""} /></Field>
            </fieldset>
          ))}
          <Button type="submit" disabled={pending}>{t("common.save")}</Button>
        </>
      )}
    </AdminForm>
  );
}
