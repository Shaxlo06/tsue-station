import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { listAssignments } from "@/lib/services/evaluations";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function EvaluationsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "evaluations.submit");
  const items = await listAssignments(session);
  return (
    <>
      <PageTitle title={t("dashboard.assignedProjects")} text={t("dashboard.evaluationsText")} />
      {items.length ? (
        <Card className="divide-y divide-line">
          {items.map((e) => (
            <Link key={e.id} href={localePath(locale, `/dashboard/evaluations/${e.id}`)} className="flex flex-wrap items-center justify-between gap-3 p-5 hover:bg-off-white">
              <div>
                <p className="font-medium">{e.application?.project_name ?? "—"}</p>
                <p className="text-xs text-muted">{e.application?.reference_no} · {e.application?.applicant_category ? t(`categories.${e.application.applicant_category}`) : ""} · {formatDate(e.created_at, locale)}</p>
              </div>
              <div className="flex items-center gap-2">
                {e.total_score != null ? <span className="font-mono text-sm">{e.total_score}</span> : null}
                <Badge tone={e.status === "submitted" ? "green" : e.conflict_of_interest ? "red" : "amber"}>{t(`dashboard.eval_${e.status}`)}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      ) : <EmptyState title={t("dashboard.noAssignments")} />}
    </>
  );
}
