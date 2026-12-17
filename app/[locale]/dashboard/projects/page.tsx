import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePageSession } from "@/lib/auth/session";
import { listOwnApplications } from "@/lib/services/applications";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";
import { STATUS_TONE } from "@/lib/status-tones";

export default async function MyProjects({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale);
  const apps = await listOwnApplications(session.id);
  const L = (p: string) => localePath(locale, p);
  return (
    <>
      <PageTitle title={t("dashboard.projects")} actions={<Link href={L("/dashboard/projects/new")} className={buttonVariants({})}>{t("dashboard.newProject")}</Link>} />
      {apps.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <tr><th className="px-5 py-3 font-medium">{t("apply.projectName")}</th><th className="px-5 py-3 font-medium">{t("apply.reference")}</th><th className="px-5 py-3 font-medium">{t("apply.category")}</th><th className="px-5 py-3 font-medium">{t("common.status")}</th><th className="px-5 py-3 font-medium">{t("common.date")}</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {apps.map((a) => (
                <tr key={a.id} className="hover:bg-off-white">
                  <td className="px-5 py-3"><Link href={L(`/dashboard/projects/${a.id}`)} className="font-medium text-brand hover:underline">{a.project_name || t("dashboard.untitled")}</Link>{a.is_demo ? <Badge className="ml-2" tone="amber">{t("common.demo")}</Badge> : null}</td>
                  <td className="px-5 py-3 font-mono text-xs">{a.reference_no}</td>
                  <td className="px-5 py-3">{a.applicant_category ? t(`categories.${a.applicant_category}`) : "—"}</td>
                  <td className="px-5 py-3"><Badge tone={STATUS_TONE[a.status]}>{t(`appStatus.${a.status}`)}</Badge></td>
                  <td className="px-5 py-3 text-muted">{formatDate(a.submitted_at ?? a.updated_at, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <EmptyState title={t("dashboard.noProjects")} action={<Link href={L("/dashboard/projects/new")} className={buttonVariants({})}>{t("dashboard.startApplication")}</Link>} />
      )}
    </>
  );
}
