import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requirePagePermission } from "@/lib/auth/session";
import { listApplicationsAdmin } from "@/lib/services/admin-applications";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";
import { APPLICANT_CATEGORIES, APPLICATION_STATUSES, SUBMISSION_SOURCES } from "@/lib/constants";
import { STATUS_TONE } from "@/lib/status-tones";

export default async function AdminApplications({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "applications.view_all");
  const q = await searchParams;
  const f = { q: sp(q.q), status: sp(q.status), category: sp(q.category), source: sp(q.source) };
  const res = await listApplicationsAdmin(session, { ...f, page: Number(sp(q.page)) || 1 });
  const base = localePath(locale, "/admin/applications");
  const title = f.category ? t(`admin.menu.${{ student: "students", staff: "staff", researcher: "researchers", partner: "partnerProjects" }[f.category] ?? "applications"}`) : t("admin.menu.applications");
  return (
    <>
      <PageTitle title={title} text={`${t("common.total")}: ${res.total}`} />
      <form method="get" action={base} className="mb-6 grid gap-2 md:grid-cols-[1fr_180px_180px_160px_auto]">
        <label className="sr-only" htmlFor="aq">{t("common.search")}</label>
        <Input id="aq" name="q" defaultValue={f.q} placeholder={t("admin.searchApplications")} type="search" />
        <label className="sr-only" htmlFor="as">{t("common.status")}</label>
        <Select id="as" name="status" defaultValue={f.status ?? ""}><option value="">{t("common.status")}: {t("common.all")}</option>{APPLICATION_STATUSES.filter((s) => s !== "draft").map((s) => <option key={s} value={s}>{t(`appStatus.${s}`)}</option>)}</Select>
        <label className="sr-only" htmlFor="ac">{t("apply.category")}</label>
        <Select id="ac" name="category" defaultValue={f.category ?? ""}><option value="">{t("apply.category")}: {t("common.all")}</option>{APPLICANT_CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}</Select>
        <label className="sr-only" htmlFor="asrc">{t("admin.source")}</label>
        <Select id="asrc" name="source" defaultValue={f.source ?? ""}><option value="">{t("admin.source")}: {t("common.all")}</option>{SUBMISSION_SOURCES.map((s) => <option key={s} value={s}>{t(`admin.source_${s}`)}</option>)}</Select>
        <Button type="submit">{t("common.filters")}</Button>
      </form>
      {res.items.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <tr><th className="px-4 py-3 font-medium">{t("apply.reference")}</th><th className="px-4 py-3 font-medium">{t("apply.projectName")}</th><th className="px-4 py-3 font-medium">{t("admin.applicant")}</th><th className="px-4 py-3 font-medium">{t("apply.category")}</th><th className="px-4 py-3 font-medium">{t("admin.source")}</th><th className="px-4 py-3 font-medium">{t("common.score")}</th><th className="px-4 py-3 font-medium">{t("common.status")}</th><th className="px-4 py-3 font-medium">{t("admin.submittedAt")}</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {res.items.map((a) => (
                <tr key={a.id} className="hover:bg-off-white">
                  <td className="px-4 py-3 font-mono text-xs"><Link href={localePath(locale, `/admin/applications/${a.id}`)} className="text-brand hover:underline">{a.reference_no}</Link></td>
                  <td className="px-4 py-3"><Link href={localePath(locale, `/admin/applications/${a.id}`)} className="font-medium hover:underline">{a.project_name || "—"}</Link>{a.is_demo ? <Badge tone="amber" className="ml-2">{t("common.demo")}</Badge> : null}</td>
                  <td className="px-4 py-3">{a.full_name}</td>
                  <td className="px-4 py-3">{a.applicant_category ? t(`categories.${a.applicant_category}`) : "—"}</td>
                  <td className="px-4 py-3">{t(`admin.source_${a.submission_source}`)}</td>
                  <td className="px-4 py-3 font-mono">{a.final_score ?? "—"}</td>
                  <td className="px-4 py-3"><Badge tone={STATUS_TONE[a.status]}>{t(`appStatus.${a.status}`)}</Badge></td>
                  <td className="px-4 py-3 text-muted">{formatDate(a.submitted_at, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : <EmptyState title={t("common.noResults")} />}
      <Pagination page={res.page} total={res.total} pageSize={res.pageSize} basePath={base} query={f} locale={locale} />
    </>
  );
}
