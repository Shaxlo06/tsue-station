import { PageTitle } from "@/components/app/app-shell";
import { Donut, HBars, MonthlyLine, MoneyBars } from "@/components/app/charts";
import { Card, EmptyState } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { getAdminAnalytics } from "@/lib/services/analytics";
import { getT, tr } from "@/lib/i18n/messages";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function AdminHome({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "admin.access");
  const a = await getAdminAnalytics();
  const kpis = (["total", "new", "review", "approved", "rejected", "incubation", "research", "pilot", "funded", "commercialized"] as const).map((k) => [t(`admin.kpi.${k}`), a.kpi[k]] as const);
  const hasApps = a.kpi.total > 0;
  return (
    <>
      <PageTitle title={t("admin.menu.overview")} text={t("admin.overviewText", { n: a.kpi.newLast30 })} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {kpis.map(([label, value]) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      {hasApps ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card className="p-6 lg:col-span-2"><h2 className="mb-4 font-semibold">{t("admin.charts.monthly")}</h2><MonthlyLine data={a.months} label={t("admin.kpi.total")} /></Card>
          <Card className="p-6"><h2 className="mb-4 font-semibold">{t("admin.charts.byCategory")}</h2><Donut data={a.byCategory.map((c) => ({ name: t(`categories.${c.key}`), value: c.count }))} /></Card>
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">{t("admin.charts.approvalRate")}</h2>
            <p className="font-[family-name:var(--font-display)] text-6xl font-semibold text-brand">{a.approvalRate == null ? "—" : `${a.approvalRate}%`}</p>
            <p className="mt-2 text-sm text-muted">{t("admin.kpi.approved")}: {a.kpi.approved} · {t("admin.kpi.rejected")}: {a.kpi.rejected}</p>
          </Card>
          <Card className="p-6"><h2 className="mb-4 font-semibold">{t("admin.charts.byIndustry")}</h2>{a.byIndustry.length ? <HBars data={a.byIndustry.map((x) => ({ name: t(`industries.${x.key}`), value: x.count }))} label={t("dashboard.projects")} /> : <p className="text-sm text-muted">—</p>}</Card>
          <Card className="p-6"><h2 className="mb-4 font-semibold">{t("admin.charts.byStage")}</h2>{a.byStage.length ? <HBars data={a.byStage.map((x) => ({ name: t(`stages.${x.key}`), value: x.count }))} label={t("dashboard.projects")} /> : <p className="text-sm text-muted">—</p>}</Card>
          <Card className="p-6"><h2 className="mb-4 font-semibold">{t("admin.charts.funding")}</h2><MoneyBars data={a.fundingByMonth} label={t("admin.menu.investments")} /><p className="mt-2 text-xs text-muted">{t("admin.fundingNote")}</p></Card>
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">{t("admin.charts.programs")}</h2>
            {a.programPerf.length ? (
              <table className="w-full text-sm"><thead className="text-left text-xs text-muted"><tr><th className="pb-2 font-medium">{t("pages.program")}</th><th className="pb-2 text-right font-medium">{t("admin.kpi.total")}</th><th className="pb-2 text-right font-medium">{t("dashboard.projects")}</th></tr></thead>
                <tbody className="divide-y divide-line">{a.programPerf.map((p) => <tr key={p.key}><td className="py-2">{tr(p.title, locale)}</td><td className="py-2 text-right font-mono">{p.applications}</td><td className="py-2 text-right font-mono">{p.projects}</td></tr>)}</tbody></table>
            ) : <p className="text-sm text-muted">—</p>}
          </Card>
        </div>
      ) : (
        <div className="mt-6"><EmptyState title={t("admin.noData")} text={t("admin.noDataText")} /></div>
      )}
    </>
  );
}
