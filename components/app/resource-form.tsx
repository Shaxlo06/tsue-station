"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { submitWithoutReset } from "@/components/forms/submit";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { StartupPreview } from "./startup-preview";
import type { FieldDef } from "@/lib/admin/resources";
import type { ActionResult } from "@/lib/actions";
import { localePath, locales } from "@/lib/i18n/config";

type Row = Record<string, unknown>;

export function fieldLabel(t: ReturnType<typeof useI18n>["t"], label: string) {
  if (t.has(label)) return t(label);
  const k = `admin.fields.${label.toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "")}`;
  return t.has(k) ? t(k) : label;
}

function toLocalInput(iso: unknown) {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000); // Asia/Tashkent (UTC+5)
  return d.toISOString().slice(0, 16);
}

export function ResourceForm({ resource, fields, row, action, projects, relations = {}, initial = {} }: { resource: string; fields: FieldDef[]; row: Row | null; action: (state: unknown, form: FormData) => Promise<ActionResult<{ id: string }>>; projects: { id: string; name: string }[]; relations?: Record<string, { value: string; label: string }[]>; initial?: Record<string, string> }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);
  const [tab, setTab] = useState<(typeof locales)[number]>("uz");
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(t("admin.saved"));
      if (!row && state.data) router.push(localePath(locale, `/admin/r/${resource}/${state.data.id}`));
      else router.refresh();
    } else toast.error(t(state.error));
  }, [state, t, router, row, locale, resource]);
  const fe = (n: string) => (state && !state.ok && state.fieldErrors?.[n] ? t(state.fieldErrors[n]) : undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const hint = (f: FieldDef) => (f.help ? (t.has(f.help) ? t(f.help) : f.help) : undefined);
  const hasI18n = fields.some((f) => f.type.startsWith("i18n"));

  return (
    <form ref={formRef} action={formAction} onSubmit={submitWithoutReset(formAction)} className="space-y-5" encType="multipart/form-data" data-resource={resource}>
      {resource === "startups" ? <StartupPreview formRef={formRef} locale={tab} /> : null}
      {hasI18n ? (
        <div role="tablist" aria-label={t("nav.language")} className="inline-flex rounded-full border border-line p-1">
          {locales.map((l) => (
            <button key={l} type="button" role="tab" aria-selected={tab === l} onClick={() => setTab(l)} className={`rounded-full px-4 py-1 text-xs font-semibold uppercase ${tab === l ? "bg-ink text-white" : "text-muted"}`}>{l}</button>
          ))}
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((f) => {
          const v = row?.[f.name];
          const id = `rf-${f.name}`;
          const label = <>{fieldLabel(t, f.label)}{f.private ? <span className="ml-2 rounded bg-lavender px-1.5 text-[10px] uppercase">{t("admin.private")}</span> : null}</>;
          const wide = ["textarea", "i18n-textarea", "image"].includes(f.type);
          const cls = wide ? "md:col-span-2" : "";
          switch (f.type) {
            case "i18n":
            case "i18n-textarea": {
              const obj = (v ?? {}) as Record<string, string>;
              return (
                <div key={f.name} className={cls}>
                  {locales.map((l) => (
                    <div key={l} hidden={tab !== l}>
                      <Field label={<>{label} <span className="text-xs uppercase text-muted">({l})</span></>} htmlFor={`${id}-${l}`} required={f.required && l === "uz"} error={l === "uz" ? fe(f.name) : undefined} hint={hint(f)}>
                        {f.type === "i18n" ? <Input id={`${id}-${l}`} name={`${f.name}.${l}`} defaultValue={obj[l] ?? ""} /> : <Textarea id={`${id}-${l}`} name={`${f.name}.${l}`} rows={f.name === "short_description" ? 3 : 6} defaultValue={obj[l] ?? ""} />}
                      </Field>
                    </div>
                  ))}
                </div>
              );
            }
            case "textarea":
              return <Field key={f.name} className={cls} label={label} htmlFor={id} required={f.required} error={fe(f.name)}><Textarea id={id} name={f.name} rows={5} defaultValue={(v as string) ?? ""} /></Field>;
            case "select":
              return (
                <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)}>
                  <Select id={id} name={f.name} defaultValue={(v as string) ?? ""}>
                    {!f.required ? <option value="">—</option> : null}
                    {f.options?.map((o) => <option key={o} value={o}>{f.optionsPrefix && t.has(`${f.optionsPrefix}.${o}`) ? t(`${f.optionsPrefix}.${o}`) : o}</option>)}
                  </Select>
                </Field>
              );
            case "boolean":
              return <label key={f.name} className="flex items-center gap-2 self-end pb-2 text-sm"><Checkbox name={f.name} defaultChecked={Boolean(v)} />{label}</label>;
            case "tags":
              return <Field key={f.name} label={label} htmlFor={id} hint={t("admin.commaSeparated")}><Input id={id} name={f.name} defaultValue={Array.isArray(v) ? v.join(", ") : ""} /></Field>;
            case "date":
              return <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)} hint={hint(f)}><Input id={id} type="date" name={f.name} defaultValue={(v as string)?.slice(0, 10) ?? ""} /></Field>;
            case "datetime":
              return <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)} hint="Asia/Tashkent"><Input id={id} type="datetime-local" name={f.name} defaultValue={toLocalInput(v)} /></Field>;
            case "number":
              return <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)}><Input id={id} inputMode="decimal" name={f.name} defaultValue={v == null ? "" : String(v)} /></Field>;
            case "relation":
              return (
                <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)}>
                  <Select id={id} name={f.name} defaultValue={(v as string) ?? initial[f.name] ?? ""}><option value="">—</option>{(relations[f.name] ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>
                </Field>
              );
            case "lines":
            case "team": {
              const lines = Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : [(x as { name: string }).name, (x as { role?: string }).role].filter(Boolean).join(" — "))) : [];
              return <Field key={f.name} label={label} htmlFor={id} error={fe(f.name)} hint={hint(f)}><Textarea id={id} name={f.name} rows={4} defaultValue={lines.join("\n")} /></Field>;
            }
            case "project":
              return (
                <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)}>
                  <Select id={id} name={f.name} defaultValue={(v as string) ?? ""}><option value="">—</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
                </Field>
              );
            case "image":
              return (
                <Field key={f.name} className={cls} label={label} htmlFor={`${id}-file`} error={fe(f.name)} hint={t("admin.imageHint")}>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input id={id} name={f.name} defaultValue={(v as string) ?? ""} placeholder="/images/…" aria-label={`${fieldLabel(t, f.label)} URL`} />
                    <input id={`${id}-file`} type="file" name={`${f.name}__file`} accept="image/jpeg,image/png,image/webp" className="text-sm" />
                  </div>
                </Field>
              );
            default:
              return <Field key={f.name} label={label} htmlFor={id} required={f.required} error={fe(f.name)} hint={f.type === "slug" ? t("admin.slugHint") : undefined}><Input id={id} name={f.name} type={f.type === "email" ? "email" : f.type === "url" ? "url" : "text"} defaultValue={(v as string) ?? ""} /></Field>;
          }
        })}
      </div>
      <div className="flex gap-2 border-t border-line pt-5">
        <Button type="submit" disabled={pending}>{pending ? t("common.saving") : t("common.save")}</Button>
        <Link href={localePath(locale, `/admin/r/${resource}`)} className="rounded-full px-5 py-2.5 text-sm text-muted hover:text-ink">{t("common.cancel")}</Link>
      </div>
    </form>
  );
}
