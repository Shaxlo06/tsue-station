import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { InvestorRequest } from "@/components/app/investor-request";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { investorWorkspace } from "@/lib/services/investors";
import { ServiceError } from "@/lib/services/errors";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function InvestorSpace({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "investor.request");
  const ws = await investorWorkspace(session).catch((e) => (e instanceof ServiceError ? null : Promise.reject(e)));
  if (!ws) return (<><PageTitle title={t("dashboard.investorSpace")} /><EmptyState title={t("dashboard.investorNotLinked")} /></>);
  const requested = new Map(ws.requests.map((r) => [r.project_id, r]));
  return (
    <>
      <PageTitle title={t("dashboard.investorSpace")} text={`${ws.investor.name} · ${t("dashboard.investorText")}`} />
      <div className="grid gap-4 md:grid-cols-2">
        {ws.projects.map((p) => {
          const r = requested.get(p.id);
          return (
            <Card key={p.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div><Link href={localePath(locale, `/startups/${p.slug}`)} className="font-semibold hover:underline">{p.name}</Link>{p.tagline ? <p className="mt-1 text-sm text-muted">{p.tagline}</p> : null}</div>
                <Badge tone="green">{t(`stages.${p.stage}`)}</Badge>
              </div>
              <div className="mt-4">{r ? <Badge tone="blue">{t(`dashboard.reqStatus_${r.status}`)} · {formatDate(r.created_at, locale)}</Badge> : <InvestorRequest projectId={p.id} />}</div>
            </Card>
          );
        })}
      </div>
      {!ws.projects.length ? <EmptyState title={t("common.emptyTitle")} /> : null}
    </>
  );
}
