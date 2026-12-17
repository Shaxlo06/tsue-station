"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { Check, FileUp, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button, buttonVariants } from "@/components/ui/button";
import { applicationSubmitSchema, type ApplicationFormValues } from "@/lib/validations/application";
import { APPLICANT_CATEGORIES, DEGREE_LEVELS, DOCUMENT_KINDS, INDUSTRIES, PROJECT_CATEGORIES, PROJECT_STAGES, RESEARCHER_SUBTYPES, STREAM_STYLES, ALLOWED_UPLOAD_TYPES } from "@/lib/constants";
import { confirmUploadAction, deleteDocumentAction, requestUploadAction, saveDraftAction, submitApplicationAction } from "@/app/actions/dashboard";
import { localePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Doc = { id: string; file_name: string; kind: string; size_bytes: number };

const STEP_FIELDS: string[][] = [
  ["applicant_category", "full_name", "phone", "email", "organization", "faculty", "department", "position", "researcher_subtype", "details"],
  ["project_name", "project_category", "industry_code", "summary", "problem", "solution", "target_audience", "innovation", "current_stage", "program_id"],
  ["founder_name", "team_members", "mentor_name"],
  ["business_model", "market_potential", "implementation_plan", "estimated_budget", "requested_funding", "expected_impact", "required_support"],
  [],
  ["consent"],
];


export function ApplicationWizard({
  initial,
  applicationId: initialId,
  reference,
  revisionComment,
  programs,
  documents: initialDocs,
  maxMb,
  initialStep = 0,
}: {
  initial: ApplicationFormValues;
  applicationId: string | null;
  reference?: string | null;
  revisionComment?: string | null;
  programs: { id: string; title: string }[];
  documents: Doc[];
  maxMb: number;
  initialStep?: number;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState(Math.min(5, Math.max(0, initialStep)));
  const [applicationId, setApplicationId] = useState(initialId);
  const [ref, setRef] = useState(reference ?? null);
  const [docs, setDocs] = useState<Doc[]>(initialDocs);
  const [pending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState<string | null>(null);
  const form = useForm<ApplicationFormValues>({ defaultValues: initial, mode: "onBlur" });
  const { register, watch, getValues, setError, clearErrors, formState, control } = form;
  const team = useFieldArray({ control, name: "team_members" });
  // eslint-disable-next-line react-hooks/incompatible-library -- RHF watch() is intentionally re-read each render
  const category = watch("applicant_category");
  const steps = t.list("apply.steps");

  const err = (name: string) => {
    const parts = name.split(".");
    let node: unknown = formState.errors;
    for (const p of parts) node = node && typeof node === "object" ? (node as Record<string, unknown>)[p] : undefined;
    const msg = (node as { message?: string } | undefined)?.message;
    return msg ? t(msg) : undefined;
  };
  const a = (name: string) => ({ "aria-invalid": Boolean(err(name)) || undefined });

  /** Validate with the shared submit schema, keeping only issues for the given steps. */
  const validateSteps = (indices: number[]) => {
    clearErrors();
    const fields = indices.flatMap((i) => STEP_FIELDS[i]);
    const result = applicationSubmitSchema.safeParse(getValues());
    if (result.success) return true;
    const issues = result.error.issues.filter((i) => fields.includes(String(i.path[0])));
    for (const issue of issues) setError(issue.path.join(".") as FieldPath<ApplicationFormValues>, { message: issue.message });
    return issues.length === 0;
  };

  const save = (nextStep?: number, quiet = false) =>
    new Promise<string | null>((resolve) => {
      startTransition(async () => {
        const res = await saveDraftAction(applicationId, { ...getValues(), current_step: (nextStep ?? step) + 1 } as never);
        if (!res.ok) {
          toast.error(t(res.error));
          if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) setError(k as FieldPath<ApplicationFormValues>, { message: v });
          return resolve(null);
        }
        if (!applicationId && res.data) {
          setApplicationId(res.data.id);
          setRef(res.data.reference);
          window.history.replaceState(null, "", localePath(locale, `/dashboard/projects/${res.data.id}?edit=1`));
        }
        if (!quiet) toast.success(t("apply.draftSaved"));
        resolve(res.data?.id ?? applicationId);
      });
    });

  const goNext = async () => {
    if (!validateSteps([step])) return;
    const id = await save(step + 1, true);
    if (id) setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0 });
  };

  const submit = async () => {
    if (!validateSteps([0, 1, 2, 3, 5])) {
      toast.error(t("apply.incomplete"));
      const firstBad = [0, 1, 2, 3, 5].find((i) => STEP_FIELDS[i].some((f) => err(f) || Object.keys(formState.errors).includes(f)));
      if (firstBad !== undefined) setStep(firstBad);
      return;
    }
    const id = await save(5, true);
    if (!id) return;
    startTransition(async () => {
      const res = await submitApplicationAction(id);
      if (!res.ok) {
        toast.error(t(res.error));
        return;
      }
      const reference = res.data?.reference ?? ref ?? "";
      toast.success(`${t("apply.submitted")} ${t("apply.reference")}: ${reference}`);
      setSubmitted(reference);
      router.refresh();
    });
  };

  if (submitted !== null) {
    return (
      <div className="rounded-3xl bg-soft-green p-10 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand text-lime"><Check className="h-7 w-7" aria-hidden /></div>
        <h2 className="mt-6 text-3xl font-semibold tracking-tight">{t("apply.submitted")}</h2>
        <p className="mt-3 text-muted">{t("apply.reference")}: <strong className="font-mono text-ink">{submitted}</strong></p>
        <Link href={localePath(locale, applicationId ? `/dashboard/projects/${applicationId}` : "/dashboard/projects")} className={buttonVariants({ className: "mt-8" })}>{t("dashboard.projects")}</Link>
      </div>
    );
  }

  const text = (name: FieldPath<ApplicationFormValues>, label: string, opts: { required?: boolean; area?: boolean; type?: string; rows?: number } = {}) => (
    <Field label={label} htmlFor={`f-${name}`} required={opts.required} error={err(name)}>
      {opts.area ? <Textarea id={`f-${name}`} rows={opts.rows ?? 4} {...register(name)} {...a(name)} /> : <Input id={`f-${name}`} type={opts.type ?? "text"} {...register(name)} {...a(name)} />}
    </Field>
  );

  return (
    <div>
      {revisionComment ? (
        <div className="mb-6 rounded-xl border border-[#f0d9a8] bg-amber-soft p-4 text-sm">
          <p className="font-semibold">{t("apply.revisionNote")}</p>
          <p className="mt-1 whitespace-pre-line">{revisionComment}</p>
        </div>
      ) : null}
      {/* stepper */}
      <ol className="mb-10 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Steps">
        {steps.map((label, i) => (
          <li key={label}>
            <button type="button" onClick={() => (i < step || applicationId ? setStep(i) : undefined)} aria-current={i === step ? "step" : undefined} className="w-full text-left">
              <span className={cn("block h-1 rounded-full", i <= step ? "bg-brand" : "bg-line")} />
              <span className={cn("mt-2 block text-xs font-medium", i === step ? "text-ink" : "text-muted")}>{i + 1}. {label}</span>
            </button>
          </li>
        ))}
      </ol>
      {ref ? <p className="mb-6 text-xs text-muted">{t("apply.reference")}: <span className="font-mono">{ref}</span></p> : null}

      <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-6">
        {step === 0 ? (
          <section className="space-y-6">
            <h2 className="text-2xl font-semibold tracking-tight">{t("apply.stepApplicant")}</h2>
            <fieldset>
              <legend className="mb-3 text-sm font-medium">{t("apply.category")} <span className="text-danger">*</span></legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {APPLICANT_CATEGORIES.map((c) => (
                  <label key={c} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border-2 p-4 transition-colors", category === c ? "border-brand " + STREAM_STYLES[c].bg : "border-line hover:border-ink/30")}>
                    <input type="radio" value={c} {...register("applicant_category")} className="accent-[#103d2e]" />
                    <span className="font-medium">{t(`categories.${c}`)}</span>
                  </label>
                ))}
              </div>
              {err("applicant_category") ? <p className="mt-2 text-xs text-danger">{err("applicant_category")}</p> : null}
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("full_name", t("forms.fullName"), { required: true })}
              {text("phone", t("forms.phone"), { required: true, type: "tel" })}
              {text("email", t("forms.email"), { required: true, type: "email" })}
              {text("organization", t("forms.organization"))}
              {category !== "partner" ? text("faculty", t("forms.faculty"), { required: category === "student" }) : null}
              {category !== "student" && category !== "partner" ? text("department", t("forms.department"), { required: category === "staff" }) : null}
              {category !== "partner" ? text("position", t("forms.position"), { required: category === "staff" }) : null}
            </div>
            {category === "student" ? (
              <div className="grid gap-4 rounded-2xl bg-soft-green p-5 sm:grid-cols-3">
                <Field label={t("apply.degreeLevel")} htmlFor="f-degree" required error={err("details.degreeLevel")}>
                  <Select id="f-degree" {...register("details.degreeLevel")}><option value="">—</option>{DEGREE_LEVELS.map((d) => <option key={d} value={d}>{t(`degreeLevels.${d}`)}</option>)}</Select>
                </Field>
                {text("details.academicYear", t("apply.academicYear"), { required: true })}
                {text("details.group", t("apply.group"))}
              </div>
            ) : null}
            {category === "staff" ? <div className="rounded-2xl bg-lavender p-5">{text("details.professionalField", t("apply.professionalField"))}</div> : null}
            {category === "researcher" ? (
              <div className="grid gap-4 rounded-2xl bg-amber-soft p-5 sm:grid-cols-2">
                <Field label={t("apply.researcherSubtype")} htmlFor="f-subtype" required error={err("researcher_subtype")}>
                  <Select id="f-subtype" {...register("researcher_subtype")}><option value="">—</option>{RESEARCHER_SUBTYPES.map((s) => <option key={s} value={s}>{t(`researcherSubtypes.${s}`)}</option>)}</Select>
                </Field>
                {text("details.specialtyCode", t("apply.specialtyCode"))}
                {text("details.researchField", t("apply.researchField"), { required: true })}
                {text("details.dissertationTopic", t("apply.dissertationTopic"))}
                <div className="sm:col-span-2">{text("details.scientificDevelopment", t("apply.scientificDevelopment"), { required: true, area: true })}</div>
                {text("details.patentInfo", t("apply.patentInfo"), { area: true, rows: 2 })}
                {text("details.commercializationPotential", t("apply.commercializationPotential"), { area: true, rows: 2 })}
              </div>
            ) : null}
            {category === "partner" ? (
              <div className="grid gap-4 rounded-2xl bg-sky-soft p-5 sm:grid-cols-2">
                {text("details.orgName", t("apply.orgName"), { required: true })}
                {text("details.orgType", t("apply.orgType"))}
                {text("details.representative", t("apply.representative"), { required: true })}
                {text("details.orgIndustry", t("apply.orgIndustry"))}
                <div className="sm:col-span-2">{text("details.proposedCollaboration", t("apply.proposedCollaboration"), { required: true, area: true })}</div>
                <div className="sm:col-span-2">{text("details.dualEducation", t("apply.dualEducation"), { area: true, rows: 2 })}</div>
              </div>
            ) : null}
          </section>
        ) : null}

        {step === 1 ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">{t("apply.stepProject")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("project_name", t("apply.projectName"), { required: true })}
              <Field label={t("apply.projectCategory")} htmlFor="f-pc" required error={err("project_category")}>
                <Select id="f-pc" {...register("project_category")} {...a("project_category")}><option value="">—</option>{PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{t(`projectCategories.${c}`)}</option>)}</Select>
              </Field>
              <Field label={t("apply.industry")} htmlFor="f-ind" required error={err("industry_code")}>
                <Select id="f-ind" {...register("industry_code")} {...a("industry_code")}><option value="">—</option>{INDUSTRIES.map((c) => <option key={c} value={c}>{t(`industries.${c}`)}</option>)}</Select>
              </Field>
              <Field label={t("apply.currentStage")} htmlFor="f-stage" required error={err("current_stage")}>
                <Select id="f-stage" {...register("current_stage")} {...a("current_stage")}><option value="">—</option>{PROJECT_STAGES.slice(0, 6).map((c) => <option key={c} value={c}>{t(`stages.${c}`)}</option>)}</Select>
              </Field>
              <Field label={t("apply.program")} htmlFor="f-prog" className="sm:col-span-2">
                <Select id="f-prog" {...register("program_id")}><option value="">{t("apply.noProgram")}</option>{programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select>
              </Field>
            </div>
            {text("summary", t("apply.summary"), { required: true, area: true, rows: 3 })}
            {text("problem", t("apply.problem"), { required: true, area: true })}
            {text("solution", t("apply.solution"), { required: true, area: true })}
            {text("target_audience", t("apply.targetAudience"), { area: true, rows: 2 })}
            {text("innovation", t("apply.innovation"), { area: true })}
          </section>
        ) : null}

        {step === 2 ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">{t("apply.stepTeam")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {text("founder_name", t("apply.founder"))}
              {text("mentor_name", t("apply.mentor"))}
            </div>
            <fieldset className="space-y-3">
              <legend className="mb-2 text-sm font-medium">{t("apply.members")}</legend>
              {team.fields.map((field, i) => (
                <div key={field.id} className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-[1fr_1fr_2fr_auto]">
                  <Field label={t("apply.memberName")} htmlFor={`m-${i}-name`} error={err(`team_members.${i}.name`)}><Input id={`m-${i}-name`} {...register(`team_members.${i}.name` as const)} /></Field>
                  <Field label={t("apply.memberRole")} htmlFor={`m-${i}-role`}><Input id={`m-${i}-role`} {...register(`team_members.${i}.role` as const)} /></Field>
                  <Field label={t("apply.memberExperience")} htmlFor={`m-${i}-exp`}><Input id={`m-${i}-exp`} {...register(`team_members.${i}.experience` as const)} /></Field>
                  <Button type="button" variant="ghost" size="icon" className="self-end" onClick={() => team.remove(i)} aria-label={t("apply.removeMember")}><Trash2 className="h-4 w-4" aria-hidden /></Button>
                </div>
              ))}
              {team.fields.length < 20 ? (
                <Button type="button" variant="outline" size="sm" onClick={() => team.append({ name: "", role: "", experience: "" })}><Plus className="h-4 w-4" aria-hidden />{t("apply.addMember")}</Button>
              ) : null}
            </fieldset>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">{t("apply.stepBusiness")}</h2>
            {text("business_model", t("apply.businessModel"), { area: true, rows: 3 })}
            {text("market_potential", t("apply.marketPotential"), { area: true, rows: 3 })}
            {text("implementation_plan", t("apply.implementationPlan"), { area: true, rows: 3 })}
            <div className="grid gap-4 sm:grid-cols-2">
              {text("estimated_budget", t("apply.estimatedBudget"), { type: "text" })}
              {text("requested_funding", t("apply.requestedFunding"), { type: "text" })}
            </div>
            {text("expected_impact", t("apply.expectedImpact"), { area: true, rows: 3 })}
            {text("required_support", t("apply.requiredSupport"), { area: true, rows: 2 })}
          </section>
        ) : null}

        {step === 4 ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">{t("apply.stepFiles")}</h2>
            <p className="text-sm text-muted">{t("apply.filesHint", { n: maxMb })}</p>
            {applicationId ? (
              <div className="divide-y divide-line rounded-2xl border border-line">
                {DOCUMENT_KINDS.map((kind) => (
                  <Uploader key={kind} kind={kind} applicationId={applicationId} maxMb={maxMb} docs={docs.filter((d) => d.kind === kind)} onAdd={(d) => setDocs((x) => [...x, d])} onRemove={(id) => setDocs((x) => x.filter((d) => d.id !== id))} />
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-amber-soft p-4 text-sm">{t("apply.filesAfterSave")}</p>
            )}
          </section>
        ) : null}

        {step === 5 ? (
          <section className="space-y-6">
            <h2 className="text-2xl font-semibold tracking-tight">{t("apply.review")}</h2>
            <Review values={getValues()} docs={docs} programs={programs} />
            <label className="flex items-start gap-3 rounded-xl border border-line p-4 text-sm">
              <Checkbox {...register("consent")} className="mt-0.5" />
              <span>{t("apply.consent")} — <Link href={localePath(locale, "/privacy")} target="_blank" className="underline">{t("nav.privacy")}</Link></span>
            </label>
            {err("consent") ? <p className="text-xs text-danger">{err("consent")}</p> : null}
          </section>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <div className="flex gap-2">
            {step > 0 ? <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)} disabled={pending}>{t("common.back")}</Button> : null}
            <Button type="button" variant="ghost" onClick={() => save()} disabled={pending}>{pending ? t("common.saving") : t("apply.saveDraft")}</Button>
          </div>
          {step < 5 ? (
            <Button type="button" onClick={goNext} disabled={pending}>{t("common.continue")}</Button>
          ) : (
            <Button type="button" variant="primary" size="lg" onClick={submit} disabled={pending}>{pending ? t("common.submitting") : t("apply.submit")}</Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Uploader({ kind, applicationId, maxMb, docs, onAdd, onRemove }: { kind: string; applicationId: string; maxMb: number; docs: Doc[]; onAdd: (d: Doc) => void; onRemove: (id: string) => void }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const accept = kind === "logo" || kind === "prototype_image" ? "image/jpeg,image/png,image/webp" : Object.keys(ALLOWED_UPLOAD_TYPES).join(",");
  const upload = async (file: File) => {
    if (file.size > maxMb * 1024 * 1024) return toast.error(t("validation.fileSize", { n: maxMb }));
    setBusy(true);
    try {
      const target = await requestUploadAction({ applicationId, kind, fileName: file.name, mime: file.type, size: file.size });
      if (!target.ok || !target.data) throw new Error(target.ok ? "validation.generic" : target.error);
      const tg = target.data;
      if (tg.mode === "demo") {
        const res = await fetch(tg.url, { method: "PUT", body: file });
        if (!res.ok) throw new Error("validation.generic");
      } else {
        const { createSupabaseBrowserClient } = await import("@/lib/supabase/browser");
        const { error } = await createSupabaseBrowserClient().storage.from(tg.bucket).uploadToSignedUrl(tg.path, tg.token, file, { contentType: file.type });
        if (error) throw new Error("validation.generic");
      }
      const done = await confirmUploadAction({ applicationId, kind, fileName: file.name, mime: file.type, path: tg.path });
      if (!done.ok || !done.data) throw new Error(done.ok ? "validation.generic" : done.error);
      onAdd(done.data);
      toast.success(t("apply.uploaded"));
    } catch (e) {
      toast.error(t(e instanceof Error && e.message.includes(".") ? e.message : "validation.generic", { n: maxMb }));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{t(`docKinds.${kind}`)}</p>
        <ul className="mt-1 space-y-1">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-2 text-sm text-muted">
              <a href={`/api/documents/${d.id}`} className="underline">{d.file_name}</a>
              <span>({Math.ceil(d.size_bytes / 1024)} KB)</span>
              <button type="button" className="text-danger" aria-label={t("apply.removeFile")} onClick={async () => { const r = await deleteDocumentAction(d.id); if (r.ok) onRemove(d.id); else toast.error(t(r.error)); }}><Trash2 className="h-3.5 w-3.5" aria-hidden /></button>
            </li>
          ))}
        </ul>
      </div>
      <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer", busy && "pointer-events-none opacity-50")}>
        <FileUp className="h-4 w-4" aria-hidden />
        {busy ? t("apply.uploading") : t("apply.upload")}
        <input type="file" className="sr-only" accept={accept} disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
      </label>
    </div>
  );
}

function Review({ values, docs, programs }: { values: ApplicationFormValues; docs: Doc[]; programs: { id: string; title: string }[] }) {
  const { t } = useI18n();
  const rows = useMemo(
    () =>
      [
        [t("apply.category"), values.applicant_category ? t(`categories.${values.applicant_category}`) : ""],
        [t("forms.fullName"), values.full_name],
        [t("forms.email"), values.email],
        [t("forms.phone"), values.phone],
        [t("apply.projectName"), values.project_name],
        [t("apply.industry"), values.industry_code ? t(`industries.${values.industry_code}`) : ""],
        [t("apply.currentStage"), values.current_stage ? t(`stages.${values.current_stage}`) : ""],
        [t("apply.program"), programs.find((p) => p.id === values.program_id)?.title ?? ""],
        [t("apply.summary"), values.summary],
        [t("apply.members"), values.team_members.map((m) => m.name).filter(Boolean).join(", ")],
        [t("apply.stepFiles"), docs.map((d) => d.file_name).join(", ")],
      ] as [string, string][],
    [values, docs, programs, t],
  );
  return (
    <dl className="divide-y divide-line rounded-2xl border border-line">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[200px_1fr]">
          <dt className="text-muted">{k}</dt>
          <dd className={v ? "" : "text-danger/70"}>{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
