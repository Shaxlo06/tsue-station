import { notFound } from "next/navigation";
import { PageTitle } from "@/components/app/app-shell";
import { EvaluationForm } from "@/components/app/evaluation-form";
import { Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { getEvaluationWorkspace } from "@/lib/services/evaluations";
import { ServiceError } from "@/lib/services/errors";
import { getT, tr } from "@/lib/i18n/messages";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function EvaluationPage({ params }: PageProps<{ id: string }>) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const t = getT(locale);
  const session = await requirePagePermission(locale, "evaluations.submit");
  const ws = await getEvaluationWorkspace(session, id).catch((e) => {
    if (e instanceof ServiceError) notFound();
    throw e;
  });
  const { evaluation: ev, application: a, criteria, scores, documents } = ws;
  const fields: [string, string | null][] = [
    [t("apply.summary"), a.summary], [t("apply.problem"), a.problem], [t("apply.solution"), a.solution], [t("apply.targetAudience"), a.target_audience],
    [t("apply.innovation"), a.innovation], [t("apply.businessModel"), a.business_model], [t("apply.marketPotential"), a.market_potential],
    [t("apply.implementationPlan"), a.implementation_plan], [t("apply.expectedImpact"), a.expected_impact], [t("apply.requiredSupport"), a.required_support],
  ];
  return (
    <>
      <PageTitle title={a.project_name ?? "—"} text={`${a.reference_no} · ${a.applicant_category ? t(`categories.${a.applicant_category}`) : ""} · ${a.industry_code ? t(`industries.${a.industry_code}`) : ""}`} />
      <p className="mb-6 rounded-lg bg-lavender p-3 text-xs">{t("dashboard.confidentialNote")}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5 p-6">
          {ev.conflict_of_interest ? <p className="text-sm text-muted">{t("dashboard.conflictHidden")}</p> : (
            <>
              {fields.filter(([, v]) => v).map(([k, v]) => <div key={k}><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{k}</h3><p className="mt-1 whitespace-pre-line text-sm">{v}</p></div>)}
              {a.team_members?.length ? <div><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{t("apply.members")}</h3><ul className="mt-1 text-sm">{a.team_members.map((m, i) => <li key={i}>{m.name}{m.role ? ` — ${m.role}` : ""}</li>)}</ul></div> : null}
              {documents.length ? <div><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{t("dashboard.documents")}</h3><ul className="mt-1 space-y-1 text-sm">{documents.map((d) => <li key={d.id}><a className="text-brand underline" href={`/api/documents/${d.id}`}>{d.file_name}</a> <span className="text-xs text-muted">{t(`docKinds.${d.kind}`)}</span></li>)}</ul></div> : null}
            </>
          )}
        </Card>
        <Card className="p-6">
          <EvaluationForm
            evaluationId={ev.id}
            locked={ev.status === "submitted"}
            criteria={criteria.map((c) => ({ id: c.id, name: tr(c.name, locale), max_points: c.max_points }))}
            initial={{ conflict: ev.conflict_of_interest, conflictNote: ev.conflict_note ?? "", recommendation: ev.recommendation ?? "", comment: ev.comment ?? "", scores: Object.fromEntries(scores.map((s) => [s.criterion_id, s.score])) }}
          />
        </Card>
      </div>
    </>
  );
}
