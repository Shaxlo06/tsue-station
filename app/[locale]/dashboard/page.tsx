import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePageSession } from "@/lib/auth/session";
import { listOwnApplications } from "@/lib/services/applications";
import { listMyMentorship } from "@/lib/services/mentorship";
import { listNotifications, renderNotification } from "@/lib/services/notifications";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate, formatDateTime } from "@/lib/utils";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";
import { STATUS_TONE } from "@/lib/status-tones";

export default async function DashboardHome({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale);
  const denied = sp((await searchParams).denied);
  const [apps, mentorship, notifications] = await Promise.all([listOwnApplications(session.id), listMyMentorship(session), listNotifications(session.id, 5)]);
  const L = (p: string) => localePath(locale, p);
  const kpis = [
    [t("dashboard.submitted"), apps.filter((a) => a.status !== "draft").length],
    [t("dashboard.active"), apps.filter((a) => a.status === "approved").length],
    [t("dashboard.drafts"), apps.filter((a) => a.status === "draft").length],
    [t("dashboard.revisions"), apps.filter((a) => a.status === "revision_requested").length],
  ] as const;
  const upcoming = mentorship.flatMap((m) => m.sessions.filter((s) => s.status === "planned" && new Date(s.scheduled_at).getTime() > Date.now()).map((s) => ({ ...s, project: m.project?.name, mentor: m.mentor?.full_name }))).slice(0, 4);
  return (
    <>
      {denied ? <p className="mb-6 rounded-lg bg-amber-soft px-4 py-3 text-sm">{t("admin.noAccess")}</p> : null}
      <PageTitle title={t("dashboard.welcome", { name: session.profile.full_name?.split(" ")[0] ?? "" })} actions={<Link href={L("/dashboard/projects/new")} className={buttonVariants({})}>{t("dashboard.newProject")}</Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(([label, value]) => (
          <Card key={label} className="p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{t("dashboard.projects")}</h2><Link href={L("/dashboard/projects")} className="text-sm text-brand hover:underline">{t("common.viewAll")}</Link></div>
          {apps.length ? (
            <ul className="divide-y divide-line">
              {apps.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <Link href={L(`/dashboard/projects/${a.id}`)} className="flex items-center justify-between gap-4 py-3 hover:text-brand">
                    <span className="min-w-0"><span className="block truncate font-medium">{a.project_name || t("dashboard.untitled")}</span><span className="text-xs text-muted">{a.reference_no} · {formatDate(a.updated_at, locale)}</span></span>
                    <Badge tone={STATUS_TONE[a.status]}>{t(`appStatus.${a.status}`)}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("dashboard.noProjects")} action={<Link href={L("/dashboard/projects/new")} className={buttonVariants({ size: "sm" })}>{t("dashboard.startApplication")}</Link>} />
          )}
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">{t("dashboard.meetings")}</h2>
            {upcoming.length ? (
              <ul className="space-y-3">{upcoming.map((s) => <li key={s.id} className="rounded-lg bg-soft-green p-3 text-sm"><p className="font-medium">{s.topic}</p><p className="text-xs text-muted">{formatDateTime(s.scheduled_at, locale)} · {s.project} · {s.mentor}</p></li>)}</ul>
            ) : <p className="text-sm text-muted">{t("dashboard.noMeetings")}</p>}
          </Card>
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{t("dashboard.recentNotifications")}</h2><Link href={L("/dashboard/notifications")} aria-label={t("common.viewAll")}><ArrowRight className="h-4 w-4" aria-hidden /></Link></div>
            {notifications.length ? (
              <ul className="space-y-3">{notifications.map((n) => { const r = renderNotification(n, t); return <li key={n.id} className="text-sm"><p className={n.read_at ? "" : "font-medium"}>{r.title}</p><p className="text-xs text-muted">{formatDateTime(n.created_at, locale)}</p></li>; })}</ul>
            ) : <p className="text-sm text-muted">{t("dashboard.noNotifications")}</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
