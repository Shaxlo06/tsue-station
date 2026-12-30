import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/app/app-shell";
import { CompetitionStatusForm, ScoreForm } from "@/components/app/competition-admin";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/session";
import { getCompetitionAdmin } from "@/lib/services/competitions";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDateTime } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function CompetitionAdminPage({ params }: PageProps<{ id: string }>) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const t = getT(locale);
  const session = await requirePagePermission(locale, "content.manage");
  const data = await getCompetitionAdmin(session, id);
  if (!data) notFound();
  const { competition, criteria, jury, applications, scores } = data;
  const L = (p: string) => localePath(locale, p);
  const lists = [
    { key: "competition-criteria", title: t("admin.criteria"), rows: criteria.map((c) => ({ id: c.id, text: tr(c.name, locale), side: `${c.max_points} ${t("common.points")}` })) },
    { key: "competition-jury", title: t("admin.jury"), rows: jury.map((j) => ({ id: j.id, text: j.full_name, side: j.position ?? "" })) },
  ];
  return (
    <>
      <Link href={L("/admin/r/competitions")} className="text-sm text-muted hover:text-ink">← {t("admin.menu.competitions")}</Link>
      <PageTitle title={tr(competition.title, locale)} text={t(`contentStatus.${competition.status}`)} actions={<Link href={L(`/admin/r/competitions/${id}`)} className={buttonVariants({ variant: "outline" })}>{t("common.edit")}</Link>} />
      {!data.schemaReady ? <p className="mb-6 rounded-xl bg-amber-soft p-4" role="alert">{t("validation.schemaOutdated")}</p> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        {lists.map((l) => (
          <Card key={l.key} className="p-6">
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{l.title}</h2><Link href={L(`/admin/r/${l.key}/new?competition=${id}`)} className={buttonVariants({ size: "sm" })}>{t("common.create")}</Link></div>
            {l.rows.length ? <ul className="divide-y divide-line">{l.rows.map((r) => <li key={r.id} className="flex justify-between gap-4 py-2.5"><Link href={L(`/admin/r/${l.key}/${r.id}`)} className="text-brand hover:underline">{r.text}</Link><span className="text-right text-muted">{r.side}</span></li>)}</ul> : <p className="text-muted">{t("common.emptyTitle")}</p>}
          </Card>
        ))}
      </div>
      <div className="mt-10 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t("admin.participants")} ({applications.length})</h2>
        <div className="flex gap-2">
          <a href={`/api/competitions/${id}/export?format=xlsx`} className={buttonVariants({ variant: "outline", size: "sm" })}>Excel</a>
          <a href={`/api/competitions/${id}/export?format=csv`} className={buttonVariants({ variant: "outline", size: "sm" })}>CSV</a>
        </div>
      </div>
      {applications.length ? (
        <ul className="space-y-4">
          {applications.map((a) => (
            <Card key={a.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">{a.project_name}</h3>
                  <p className="text-sm text-muted">{a.reference_no} · {formatDateTime(a.created_at, locale)}{a.category ? ` · ${a.category}` : ""}</p>
                  <p className="mt-1 text-sm">{a.full_name} · {a.email}{a.phone ? ` · ${a.phone}` : ""}{a.team_name ? ` · ${a.team_name}` : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3"><Badge tone="brand">{t("admin.averageScore")}: {a.score ?? "—"}</Badge><CompetitionStatusForm id={a.id} status={a.status} /></div>
              </div>
              <details className="mt-4">
                <summary className="cursor-pointer font-medium text-brand">{t("common.details")}</summary>
                <p className="mt-3 whitespace-pre-line">{a.description}</p>
                {a.answers.map((x) => <div key={x.q} className="mt-3"><p className="font-bold">{x.q}</p><p className="whitespace-pre-line">{x.a}</p></div>)}
              </details>
              {criteria.length && jury.length ? (
                <div className="mt-5 border-t border-line pt-5"><ScoreForm applicationId={a.id} criteria={criteria.map((c) => ({ id: c.id, name: tr(c.name, locale), max: c.max_points }))} jury={jury.map((j) => ({ id: j.id, name: j.full_name }))} scores={scores.filter((s) => s.application_id === a.id).map((s) => ({ jury_id: s.jury_id, criterion_id: s.criterion_id, points: Number(s.points) }))} /></div>
              ) : <p className="mt-4 text-sm text-muted">{t("admin.scoringNeeds")}</p>}
            </Card>
          ))}
        </ul>
      ) : <EmptyState title={t("common.emptyTitle")} />}
    </>
  );
}
