import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePageSession } from "@/lib/auth/session";
import { listOwnCompetitionApplications } from "@/lib/services/competitions";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDateTime } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function MyCompetitions({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale, "/dashboard/competitions");
  const items = await listOwnCompetitionApplications(session.id);
  const browse = <Link href={localePath(locale, "/competitions")} className={buttonVariants({ variant: "outline" })}>{t("nav.challenges")}</Link>;
  return (
    <>
      <PageTitle title={t("nav.challenges")} actions={browse} />
      {items.length ? (
        <Card><ul className="divide-y divide-line">{items.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div><p className="font-bold">{a.project_name}</p><p className="text-sm text-muted">{tr(a.competition?.title, locale)} · {a.reference_no} · {formatDateTime(a.created_at, locale)}</p></div>
            <Badge tone={a.status === "winner" || a.status === "shortlisted" ? "brand" : "neutral"}>{t(`competitionStatus.${a.status}`)}</Badge>
          </li>
        ))}</ul></Card>
      ) : <EmptyState title={t("common.emptyTitle")} />}
    </>
  );
}
