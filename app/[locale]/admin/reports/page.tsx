import { PageTitle } from "@/components/app/app-shell";
import { Card } from "@/components/ui/misc";
import { Input, Select, Field } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/session";
import { buildReport, REPORT_TYPES, type ReportType } from "@/lib/services/reports";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export default async function AdminReports({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "reports.view");
  const q = await searchParams;
  const type = (REPORT_TYPES as readonly string[]).includes(sp(q.type) ?? "") ? (sp(q.type) as ReportType) : REPORT_TYPES[0];
  const from = sp(q.from);
  const to = sp(q.to);
  const report = await buildReport(type, from, to);
  const qs = new URLSearchParams(Object.entries({ from, to }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageTitle title={t("admin.menu.reports")} />
      <Card className="mb-6 p-6">
        <form method="get" action={localePath(locale, "/admin/reports")} className="grid items-end gap-3 md:grid-cols-[1fr_180px_180px_auto]">
          <Field label={t("admin.reportType")} htmlFor="r-type"><Select id="r-type" name="type" defaultValue={type}>{REPORT_TYPES.map((r) => <option key={r} value={r}>{t(`admin.reports.${r}`)}</option>)}</Select></Field>
          <Field label={t("admin.dateFrom")} htmlFor="r-from"><Input id="r-from" name="from" type="date" defaultValue={from} /></Field>
          <Field label={t("admin.dateTo")} htmlFor="r-to"><Input id="r-to" name="to" type="date" defaultValue={to} /></Field>
          <Button type="submit">{t("admin.generate")}</Button>
        </form>
        <div className="mt-4 flex gap-2 text-sm">
          <a className="rounded-full border border-line px-4 py-2 hover:bg-off-white" href={`/api/reports/${type}?format=csv${qs ? `&${qs}` : ""}`}>{t("admin.csv")} ↓</a>
          <a className="rounded-full border border-line px-4 py-2 hover:bg-off-white" href={`/api/reports/${type}?format=xlsx${qs ? `&${qs}` : ""}`}>{t("admin.xlsx")} ↓</a>
        </div>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><tr>{report.columns.map((c) => <th key={c} className="px-4 py-3 font-medium">{c}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {report.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="px-4 py-2">{v ?? "—"}</td>)}</tr>)}
            {!report.rows.length ? <tr><td colSpan={report.columns.length || 1} className="px-4 py-8 text-center text-muted">{t("common.noResults")}</td></tr> : null}
          </tbody>
        </table>
      </Card>
    </>
  );
}
