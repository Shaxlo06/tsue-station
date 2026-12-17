import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { CriterionForm } from "@/components/app/admin-misc-forms";
import { Badge, Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { adminDb } from "@/lib/db";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";
import type { Application, Evaluation, EvaluationCriterion } from "@/lib/types";

export default async function AdminEvaluations({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "evaluations.manage");
  const db = adminDb();
  const [{ data: crit }, { data: evals }] = await Promise.all([db.from("evaluation_criteria").select("*").order("sort_order", { ascending: true }), db.from("evaluations").select("*").order("created_at", { ascending: false }).limit(100)]);
  const criteria = (crit ?? []) as EvaluationCriterion[];
  const list = (evals ?? []) as Evaluation[];
  const appIds = [...new Set(list.map((e) => e.application_id))];
  const expertIds = [...new Set(list.map((e) => e.expert_id))];
  const [{ data: apps }, { data: experts }] = await Promise.all([
    appIds.length ? db.from("applications").select("id,reference_no,project_name").in("id", appIds) : Promise.resolve({ data: [] }),
    expertIds.length ? db.from("profiles").select("id,full_name,email").in("id", expertIds) : Promise.resolve({ data: [] }),
  ]);
  const appBy = Object.fromEntries(((apps ?? []) as Application[]).map((a) => [a.id, a]));
  const expBy = Object.fromEntries(((experts ?? []) as { id: string; full_name: string | null; email: string }[]).map((p) => [p.id, p.full_name || p.email]));
  const total = criteria.filter((c) => c.is_active).reduce((s, c) => s + c.max_points, 0);
  return (
    <>
      <PageTitle title={t("admin.menu.evaluations")} />
      <Card className="mb-6 p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{t("admin.criteria")}</h2><Badge tone={total === 100 ? "green" : "amber"}>{t("admin.criteriaTotal")}: {total}</Badge></div>
        <p className="mb-4 text-xs text-muted">{t("admin.criteriaNote")}</p>
        <div className="space-y-3">
          {criteria.map((c) => <CriterionForm key={c.id} c={{ id: c.id, code: c.code, name: c.name as Record<string, string>, max_points: c.max_points, sort_order: c.sort_order, is_active: c.is_active }} />)}
          <div className="border-t border-line pt-4"><CriterionForm /></div>
        </div>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3 font-medium">{t("apply.projectName")}</th><th className="px-4 py-3 font-medium">{t("roles.expert")}</th><th className="px-4 py-3 font-medium">{t("common.status")}</th><th className="px-4 py-3 font-medium">{t("common.score")}</th><th className="px-4 py-3 font-medium">{t("common.date")}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3"><Link className="text-brand hover:underline" href={localePath(locale, `/admin/applications/${e.application_id}`)}>{appBy[e.application_id]?.project_name ?? appBy[e.application_id]?.reference_no}</Link></td>
                <td className="px-4 py-3">{expBy[e.expert_id]}</td>
                <td className="px-4 py-3"><Badge tone={e.status === "submitted" ? "green" : "amber"}>{t(`dashboard.eval_${e.status}`)}</Badge>{e.conflict_of_interest ? <Badge tone="red" className="ml-1">{t("dashboard.conflict")}</Badge> : null}</td>
                <td className="px-4 py-3 font-mono">{e.total_score ?? "—"}</td>
                <td className="px-4 py-3 text-muted">{formatDate(e.submitted_at ?? e.created_at, locale)}</td>
              </tr>
            ))}
            {!list.length ? <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">—</td></tr> : null}
          </tbody>
        </table>
      </Card>
    </>
  );
}
