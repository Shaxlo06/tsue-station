import { notFound } from "next/navigation";
import { PageTitle } from "@/components/app/app-shell";
import { ActionButton } from "@/components/app/action-button";
import { MilestoneForm, PickForm, PublicationForm, StageForm, StatusForm } from "@/components/app/admin-forms";
import { Badge, Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getApplicationAdmin } from "@/lib/services/admin-applications";
import { STAFF_TRANSITIONS } from "@/lib/services/workflow";
import { ServiceError } from "@/lib/services/errors";
import { addMilestoneAction, assignExpertAction, assignMentorAction, changeStageAction, changeStatusAction, feedbackVisibilityAction, milestoneStatusAction, publicationAction } from "@/app/actions/admin";
import { getT } from "@/lib/i18n/messages";
import { formatDate, formatDateTime } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";
import { PROJECT_STAGES } from "@/lib/constants";
import { STATUS_TONE } from "@/lib/status-tones";

export default async function AdminApplication({ params }: PageProps<{ id: string }>) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const t = getT(locale);
  const session = await requirePagePermission(locale, "applications.view_all");
  const d = await getApplicationAdmin(session, id).catch((e) => {
    if (e instanceof ServiceError) notFound();
    throw e;
  });
  const { app, project } = d;
  const details = Object.entries(app.category_details ?? {}).filter(([, v]) => v);
  const section = (label: string, value: string | number | null | undefined) => (value ? <div><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt><dd className="mt-1 whitespace-pre-line text-sm">{value}</dd></div> : null);
  return (
    <>
      <PageTitle
        title={app.project_name || "—"}
        text={`${app.reference_no} · ${t(`admin.source_${app.submission_source}`)} · ${formatDateTime(app.submitted_at, locale)}`}
        actions={<><Badge tone={STATUS_TONE[app.status]} className="px-3 py-1 text-sm">{t(`appStatus.${app.status}`)}</Badge>{app.final_score != null ? <Badge tone="accent" className="px-3 py-1 text-sm">{t("admin.averageScore")}: {app.final_score}</Badge> : null}{app.is_demo ? <Badge tone="amber">{t("common.demo")}</Badge> : null}</>}
      />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("apply.stepApplicant")}</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              {section(t("forms.fullName"), app.full_name)}
              {section(t("apply.category"), app.applicant_category ? t(`categories.${app.applicant_category}`) : null)}
              {section(t("forms.email"), app.email)}
              {section(t("forms.phone"), app.phone)}
              {section(t("forms.organization"), app.organization)}
              {section(t("forms.faculty"), app.faculty)}
              {section(t("forms.department"), app.department)}
              {section(t("forms.position"), app.position)}
              {section(t("apply.researcherSubtype"), app.researcher_subtype ? t(`researcherSubtypes.${app.researcher_subtype}`) : null)}
              {details.map(([k, v]) => <div key={k}>{section(t.has(`apply.${k}`) ? t(`apply.${k}`) : k, k === "degreeLevel" ? t(`degreeLevels.${v}`) : v)}</div>)}
            </dl>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("apply.stepProject")}</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              {section(t("apply.projectCategory"), app.project_category ? t(`projectCategories.${app.project_category}`) : null)}
              {section(t("apply.industry"), app.industry_code ? t(`industries.${app.industry_code}`) : null)}
              {section(t("apply.currentStage"), app.current_stage ? t(`stages.${app.current_stage}`) : null)}
              {section(t("apply.founder"), app.founder_name)}
            </dl>
            <dl className="mt-4 space-y-4">
              {section(t("apply.summary"), app.summary)}
              {section(t("apply.problem"), app.problem)}
              {section(t("apply.solution"), app.solution)}
              {section(t("apply.targetAudience"), app.target_audience)}
              {section(t("apply.innovation"), app.innovation)}
              {app.team_members?.length ? <div><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{t("apply.members")}</dt><dd className="mt-1 text-sm"><ul>{app.team_members.map((m, i) => <li key={i}>{m.name}{m.role ? ` — ${m.role}` : ""}{m.experience ? ` (${m.experience})` : ""}</li>)}</ul></dd></div> : null}
              {section(t("apply.businessModel"), app.business_model)}
              {section(t("apply.marketPotential"), app.market_potential)}
              {section(t("apply.implementationPlan"), app.implementation_plan)}
              {section(t("apply.estimatedBudget"), app.estimated_budget)}
              {section(t("apply.requestedFunding"), app.requested_funding)}
              {section(t("apply.expectedImpact"), app.expected_impact)}
              {section(t("apply.requiredSupport"), app.required_support)}
            </dl>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("admin.experts")}</h2>
            <ul className="space-y-3">
              {d.evaluations.map((e) => (
                <li key={e.id} className="rounded-lg border border-line p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{e.expertName}</p>
                    <div className="flex items-center gap-2">
                      {e.conflict_of_interest ? <Badge tone="red">{t("dashboard.conflict")}</Badge> : null}
                      <Badge tone={e.status === "submitted" ? "brand" : "amber"}>{t(`dashboard.eval_${e.status}`)}</Badge>
                      {e.total_score != null ? <span className="font-mono">{e.total_score}</span> : null}
                    </div>
                  </div>
                  {e.recommendation ? <p className="mt-2">{t("dashboard.recommendation")}: {t(`dashboard.rec_${e.recommendation}`)}</p> : null}
                  {e.comment ? <p className="mt-1 whitespace-pre-line text-muted">{e.comment}</p> : null}
                  {e.status === "submitted" && can(session.roles, "evaluations.manage") ? (
                    <div className="mt-3"><ActionButton action={feedbackVisibilityAction.bind(null, e.id, !e.feedback_visible)} label={e.feedback_visible ? t("admin.hideFeedback") : t("admin.shareFeedback")} /></div>
                  ) : null}
                </li>
              ))}
              {!d.evaluations.length ? <li className="text-sm text-muted">—</li> : null}
            </ul>
            {can(session.roles, "applications.assign") ? <div className="mt-4"><PickForm action={assignExpertAction.bind(null, app.id)} name="expert" label={t("admin.assignExpert")} submit={t("admin.assign")} options={d.experts.filter((x) => !d.evaluations.some((e) => e.expert_id === x.id)).map((x) => ({ id: x.id, label: x.full_name || x.email || "" }))} /></div> : null}
          </Card>
          {project ? (
            <Card className="p-6">
              <h2 className="mb-4 text-lg font-semibold">{t("admin.publication")}</h2>
              {can(session.roles, "projects.publish") ? (
                <PublicationForm
                  action={publicationAction.bind(null, project.id)}
                  project={{ name: project.name, slug: project.slug, tagline: project.tagline ?? "", description: project.description ?? "", problem: project.problem ?? "", solution: project.solution ?? "", technology_direction: project.technology_direction ?? "", website: project.website ?? "", logo_url: project.logo_url ?? "", achievements: (project.achievements ?? []).join("\n"), public_team: (project.public_team ?? []).map((m) => (m.role ? `${m.name} — ${m.role}` : m.name)).join("\n"), is_published: project.is_published, is_featured: project.is_featured }}
                />
              ) : <p className="text-sm text-muted">{project.is_published ? t("admin.isPublished") : t("dashboard.notPublished")}</p>}
            </Card>
          ) : null}
        </div>
        <div className="space-y-6">
          {can(session.roles, "applications.review") ? (
            <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.changeStatus")}</h2><StatusForm action={changeStatusAction.bind(null, app.id)} options={STAFF_TRANSITIONS[app.status] ?? []} /></Card>
          ) : null}
          {project ? (
            <Card className="space-y-5 p-6">
              <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{t("admin.project")}</h2><Badge tone="brand">{t(`stages.${project.stage}`)}</Badge></div>
              {can(session.roles, "projects.manage") ? <StageForm action={changeStageAction.bind(null, project.id)} options={[...PROJECT_STAGES]} current={project.stage} /> : null}
              <div>
                <h3 className="mb-2 text-sm font-semibold">{t("dashboard.milestones")}</h3>
                <ul className="space-y-2">
                  {d.milestones.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-3 text-sm">
                      <span>{m.title}{m.due_date ? <span className="ml-1 text-xs text-muted">· {formatDate(m.due_date, locale)}</span> : null}</span>
                      <span className="flex gap-1">{(["planned", "in_progress", "done"] as const).map((s) => s === m.status ? <Badge key={s} tone={s === "done" ? "brand" : "blue"}>{t(`dashboard.ms_${s}`)}</Badge> : <ActionButton key={s} action={milestoneStatusAction.bind(null, m.id, s)} label={t(`dashboard.ms_${s}`)} variant="ghost" />)}</span>
                    </li>
                  ))}
                </ul>
                {can(session.roles, "projects.manage") ? <MilestoneForm action={addMilestoneAction.bind(null, project.id)} /> : null}
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">{t("admin.menu.mentorship")}</h3>
                <ul className="mb-3 space-y-1 text-sm">{d.assignments.map((a) => <li key={a.id}>{a.mentorName} <Badge>{a.status}</Badge></li>)}</ul>
                {can(session.roles, "mentorship.manage") ? <PickForm action={assignMentorAction.bind(null, project.id)} name="mentor" label={t("admin.assignMentor")} submit={t("admin.assign")} options={d.mentors.filter((m) => !d.assignments.some((a) => a.mentor_id === m.id)).map((m) => ({ id: m.id, label: m.full_name }))} /> : null}
              </div>
            </Card>
          ) : null}
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("admin.documents")}</h2>
            {d.documents.length ? <ul className="space-y-2 text-sm">{d.documents.map((doc) => <li key={doc.id} className="flex justify-between gap-2"><a href={`/api/documents/${doc.id}`} className="truncate text-brand underline">{doc.file_name}</a><span className="shrink-0 text-xs text-muted">{t(`docKinds.${doc.kind}`)}</span></li>)}</ul> : <p className="text-sm text-muted">{t("dashboard.noDocuments")}</p>}
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("admin.history")}</h2>
            <ol className="space-y-4 text-sm">
              {d.history.map((h) => (
                <li key={h.id} className="border-l-2 border-line pl-3">
                  <p className="font-medium">{h.from_value ? `${h.kind === "project_stage" ? t(`stages.${h.from_value}`) : t(`appStatus.${h.from_value}`)} → ` : ""}{h.kind === "project_stage" ? t(`stages.${h.to_value}`) : t(`appStatus.${h.to_value}`)}</p>
                  <p className="text-xs text-muted">{formatDateTime(h.created_at, locale)} · {h.changed_by ? d.names[h.changed_by] ?? "" : "—"} · {t("admin.notification")}: {t.has(`admin.notifStatus_${h.notification_status}`) ? t(`admin.notifStatus_${h.notification_status}`) : h.notification_status}</p>
                  {h.comment ? <p className="mt-1 text-xs">{h.comment}</p> : null}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
