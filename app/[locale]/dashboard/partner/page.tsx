import { PageTitle } from "@/components/app/app-shell";
import { ProposalForm } from "@/components/app/investor-request";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { partnerWorkspace } from "@/lib/services/investors";
import { ServiceError } from "@/lib/services/errors";
import { getT } from "@/lib/i18n/messages";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function PartnerSpace({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "partner.propose");
  const ws = await partnerWorkspace(session).catch((e) => (e instanceof ServiceError ? null : Promise.reject(e)));
  if (!ws) return (<><PageTitle title={t("dashboard.partnerSpace")} /><EmptyState title={t("dashboard.partnerNotLinked")} /></>);
  return (
    <>
      <PageTitle title={t("dashboard.partnerSpace")} text={ws.partner.name} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("dashboard.newProposal")}</h2><ProposalForm /></Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("dashboard.myProposals")}</h2>
          {ws.items.length ? (
            <ul className="space-y-3">{ws.items.map((i) => <li key={i.id} className="rounded-lg border border-line p-4 text-sm"><div className="flex justify-between gap-2"><p className="font-medium">{i.title}</p><Badge>{t(`dashboard.proposalStatus_${i.status}`)}</Badge></div><p className="mt-1 text-xs text-muted">{t(`dashboard.proposal_${i.project_type}`)} · {formatDate(i.created_at, locale)}</p>{i.description ? <p className="mt-2 text-muted">{i.description}</p> : null}</li>)}</ul>
          ) : <p className="text-sm text-muted">—</p>}
        </Card>
      </div>
    </>
  );
}
