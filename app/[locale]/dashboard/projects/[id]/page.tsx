import Link from "next/link";
import { modernIfUzbek } from "@/lib/i18n/uzbek";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/app/app-shell";
import { ActionButton } from "@/components/app/action-button";
import { ApplicationWizard } from "@/components/forms/application-wizard";
import { Badge, Card } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePageSession } from "@/lib/auth/session";
import { getApplicationForApplicant } from "@/lib/services/applications";
import { listConsentRequests } from "@/lib/services/investors";
import { wizardOptions } from "@/lib/services/wizard-data";
import { ServiceError } from "@/lib/services/errors";
import { adminDb } from "@/lib/db";
import { fromApplicationRow } from "@/lib/validations/application";
import { consentAction, deleteDraftAction, withdrawApplicationAction } from "@/app/actions/dashboard";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate, formatDateTime } from "@/lib/utils";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";
import { STATUS_TONE } from "@/lib/status-tones";
import type { Milestone, Project } from "@/lib/types";

const EDITABLE = ["draft", "revision_requested"];

export default async function ProjectDetail({ params, searchParams }: PageProps<{ id: string }>) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const t = getT(locale);
  const session = await requirePageSession(locale, `/dashboard/projects/${id}`);
  const data = await getApplicationForApplicant(session, id).catch((e) => {
    if (e instanceof ServiceError) notFound();
    throw e;
  });
  const { app, history, documents, feedback } = data;
  const edit = EDITABLE.includes(app.status) && (app.status === "draft" || sp((await searchParams).edit) === "1");
  const L = (p: string) => localePath(locale, p);

  if (edit) {
    const { programs, maxMb } = await wizardOptions(locale);
    return (
      <>
        <PageTitle title={app.project_name || t("pages.applyTitle")} text={`${t("apply.reference")}: ${app.reference_no}`} actions={app.status === "draft" ? <ActionButton action={deleteDraftAction.bind(null, app.id)} label={t("common.delete")} variant="danger" confirm={t("dashboard.confirmDeleteDraft")} redirectTo={L("/dashboard/projects")} /> : null} />
        <ApplicationWizard
          initial={fromApplicationRow(app as unknown as Record<string, unknown>)}
          applicationId={app.id}
          reference={app.reference_no}
          revisionComment={app.status === "revision_requested" ? app.revision_comment : null}
          programs={programs}
          documents={documents.map((d) => ({ id: d.id, file_name: d.file_name, kind: d.kind, size_bytes: d.size_bytes }))}
          maxMb={maxMb}
          initialStep={Math.max(0, (app.current_step ?? 1) - 1)}
        />
      </>
    );
  }

  let project: Project | null = null;
  let milestones: Milestone[] = [];
  if (app.project_id) {
    const db = adminDb();
    const [{ data: p }, { data: ms }] = await Promise.all([
      db.from("projects").select("id,name,slug,stage,is_published").eq("id", app.project_id).eq("owner_id", session.id).maybeSingle(),
      db.from("project_milestones").select("*").eq("project_id", app.project_id).order("due_date", { ascending: true }),
    ]);
    project = p as Project | null;
    milestones = project ? ((ms ?? []) as Milestone[]) : [];
  }
  const consents = (await listConsentRequests(session)).filter((r) => r.project_id === app.project_id);

  return (
    <>
      <PageTitle
        title={app.project_name || t("dashboard.untitled")}
        text={`${t("apply.reference")}: ${app.reference_no}`}
        actions={
          <>
            <Badge tone={STATUS_TONE[app.status]} className="px-3 py-1 text-sm">{t(`appStatus.${app.status}`)}</Badge>
            {app.status === "revision_requested" ? <Link href={L(`/dashboard/projects/${app.id}?edit=1`)} className={buttonVariants({ size: "sm" })}>{t("dashboard.continueEdit")}</Link> : null}
            {!["approved", "rejected", "withdrawn"].includes(app.status) ? <ActionButton action={withdrawApplicationAction.bind(null, app.id)} label={t("dashboard.withdraw")} variant="danger" confirm={t("dashboard.confirmWithdraw")} /> : null}
          </>
        }
      />
      {app.status === "revision_requested" && app.revision_comment ? (
        <div className="mb-6 rounded-xl border border-[#f0d9a8] bg-amber-soft p-4 text-sm"><p className="font-semibold">{t("apply.revisionNote")}</p><p className="mt-1 whitespace-pre-line">{app.revision_comment}</p></div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("apply.stepProject")}</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">{t("apply.category")}</dt><dd>{app.applicant_category ? t(`categories.${app.applicant_category}`) : "—"}</dd></div>
              <div><dt className="text-muted">{t("apply.industry")}</dt><dd>{app.industry_code ? t(`industries.${app.industry_code}`) : "—"}</dd></div>
              <div><dt className="text-muted">{t("apply.currentStage")}</dt><dd>{app.current_stage ? t(`stages.${app.current_stage}`) : "—"}</dd></div>
              <div><dt className="text-muted">{t("admin.submittedAt")}</dt><dd>{formatDateTime(app.submitted_at, locale)}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted">{t("apply.summary")}</dt><dd className="whitespace-pre-line">{app.summary ? modernIfUzbek(app.summary) : "—"}</dd></div>
            </dl>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("dashboard.feedback")}</h2>
            {feedback.length ? (
              <ul className="space-y-3">{feedback.map((f) => <li key={f.id} className="rounded-lg bg-off-white p-4 text-sm">{f.recommendation ? <Badge tone="lavender" className="mb-2">{t(`dashboard.rec_${f.recommendation}`)}</Badge> : null}<p className="whitespace-pre-line">{f.comment || "—"}</p><p className="mt-2 text-xs text-muted">{formatDate(f.submitted_at, locale)}</p></li>)}</ul>
            ) : <p className="text-sm text-muted">{t("dashboard.noFeedback")}</p>}
          </Card>
          {project ? (
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{t("dashboard.milestones")}</h2><Badge tone="brand">{t(`stages.${project.stage}`)}</Badge></div>
              {milestones.length ? (
                <ul className="space-y-2">{milestones.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 text-sm"><span><span className="font-medium">{m.title}</span>{m.due_date ? <span className="ml-2 text-xs text-muted">{formatDate(m.due_date, locale)}</span> : null}</span><Badge tone={m.status === "done" ? "brand" : m.status === "in_progress" ? "blue" : "neutral"}>{t(`dashboard.ms_${m.status}`)}</Badge></li>)}</ul>
              ) : <p className="text-sm text-muted">{t("dashboard.noMilestones")}</p>}
              {project.is_published ? <Link href={L(`/startups/${project.slug}`)} className="mt-4 inline-block text-sm text-brand underline">{t("dashboard.publicPage")} ↗</Link> : <p className="mt-4 text-xs text-muted">{t("dashboard.notPublished")}</p>}
            </Card>
          ) : null}
          {consents.length ? (
            <Card className="p-6">
              <h2 className="mb-4 text-lg font-semibold">{t("dashboard.investorRequests")}</h2>
              <ul className="space-y-3">
                {consents.map((r) => (
                  <li key={r.id} className="rounded-lg border border-line p-4 text-sm">
                    <p className="font-medium">{r.investor?.name} — {t(`dashboard.req_${r.request_type}`)}</p>
                    {r.message ? <p className="mt-1 text-muted">{r.message}</p> : null}
                    {r.status === "awaiting_consent" ? (
                      <div className="mt-3 flex gap-2"><ActionButton action={consentAction.bind(null, r.id, true)} label={t("dashboard.consentYes")} variant="primary" /><ActionButton action={consentAction.bind(null, r.id, false)} label={t("dashboard.consentNo")} /></div>
                    ) : <Badge className="mt-2" tone={r.status === "approved" ? "brand" : "neutral"}>{t(`dashboard.reqStatus_${r.status}`)}</Badge>}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("dashboard.timeline")}</h2>
            <ol className="relative space-y-5 border-l border-line pl-5">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[1.6rem] top-1 h-2.5 w-2.5 rounded-full bg-brand" aria-hidden />
                  <p className="text-sm font-medium">{h.kind === "project_stage" ? t(`stages.${h.to_value}`) : t(`appStatus.${h.to_value}`)}</p>
                  <p className="text-xs text-muted">{formatDateTime(h.created_at, locale)}</p>
                  {h.comment && h.to_value === "revision_requested" ? <p className="mt-1 text-xs">{h.comment}</p> : null}
                </li>
              ))}
              {!history.length ? <li className="text-sm text-muted">{t("appStatus.draft")}</li> : null}
            </ol>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("dashboard.documents")}</h2>
            {documents.length ? (
              <ul className="space-y-2 text-sm">{documents.map((d) => <li key={d.id} className="flex justify-between gap-2"><a href={`/api/documents/${d.id}`} className="truncate text-brand underline">{d.file_name}</a><span className="shrink-0 text-xs text-muted">{t(`docKinds.${d.kind}`)}</span></li>)}</ul>
            ) : <p className="text-sm text-muted">{t("dashboard.noDocuments")}</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
