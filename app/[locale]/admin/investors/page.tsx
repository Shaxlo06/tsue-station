import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { ActionButton } from "@/components/app/action-button";
import { Badge, Card } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/session";
import { adminDb } from "@/lib/db";
import { forwardRequestAction } from "@/app/actions/admin";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

type Req = { id: string; investor_id: string; project_id: string; request_type: string; message: string | null; status: string; created_at: string };

export default async function AdminInvestors({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "projects.manage");
  const db = adminDb();
  const [{ data: reqs }, { data: investors }, { data: projects }] = await Promise.all([
    db.from("investment_requests").select("*").order("created_at", { ascending: false }),
    db.from("investors").select("id,name"),
    db.from("projects").select("id,name,slug"),
  ]);
  const inv = Object.fromEntries(((investors ?? []) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
  const pr = Object.fromEntries(((projects ?? []) as { id: string; name: string; slug: string }[]).map((x) => [x.id, x]));
  const list = (reqs ?? []) as Req[];
  return (
    <>
      <PageTitle title={t("admin.menu.investors")} text={t("admin.investorsText")} actions={<Link href={localePath(locale, "/admin/r/investors")} className={buttonVariants({ variant: "outline" })}>{t("admin.investorProfiles")}</Link>} />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3 font-medium">{t("roles.investor")}</th><th className="px-4 py-3 font-medium">{t("admin.project")}</th><th className="px-4 py-3 font-medium">{t("common.category")}</th><th className="px-4 py-3 font-medium">{t("common.status")}</th><th className="px-4 py-3 font-medium">{t("common.date")}</th><th className="px-4 py-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">{inv[r.investor_id]}</td>
                <td className="px-4 py-3">{pr[r.project_id]?.name}{r.message ? <p className="text-xs text-muted">{r.message}</p> : null}</td>
                <td className="px-4 py-3">{t(`dashboard.req_${r.request_type}`)}</td>
                <td className="px-4 py-3"><Badge>{t(`dashboard.reqStatus_${r.status}`)}</Badge></td>
                <td className="px-4 py-3 text-muted">{formatDate(r.created_at, locale)}</td>
                <td className="px-4 py-3 text-right">{r.status === "pending" ? <span className="inline-flex gap-1"><ActionButton action={forwardRequestAction.bind(null, r.id, "forward")} label={t("admin.forwardForConsent")} variant="primary" /><ActionButton action={forwardRequestAction.bind(null, r.id, "decline")} label={t("admin.decline")} /></span> : null}</td>
              </tr>
            ))}
            {!list.length ? <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">—</td></tr> : null}
          </tbody>
        </table>
      </Card>
      <p className="mt-4 text-xs text-muted">{t("admin.consentNote")}</p>
    </>
  );
}
