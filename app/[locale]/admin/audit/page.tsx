import { PageTitle } from "@/components/app/app-shell";
import { Card, EmptyState } from "@/components/ui/misc";
import { Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requirePagePermission } from "@/lib/auth/session";
import { adminDb } from "@/lib/db";
import { sanitizeLike } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDateTime } from "@/lib/utils";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

const PAGE_SIZE = 50;
type Log = { id: string; actor_id: string | null; action: string; entity: string; entity_id: string | null; meta: Record<string, unknown>; created_at: string };

export default async function AuditPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "audit.view");
  const query = await searchParams;
  const q = sp(query.q);
  const page = Math.max(1, Number(sp(query.page)) || 1);
  const db = adminDb();
  let request = db.from("audit_logs").select("*", { count: "exact" });
  if (q) request = request.or(`action.ilike.%${sanitizeLike(q)}%,entity.ilike.%${sanitizeLike(q)}%`);
  const { data, count } = await request.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const logs = (data ?? []) as Log[];
  const actorIds = [...new Set(logs.map((l) => l.actor_id).filter((x): x is string => Boolean(x)))];
  const { data: actors } = actorIds.length ? await db.from("profiles").select("id,full_name,email").in("id", actorIds) : { data: [] };
  const names = new Map(((actors ?? []) as { id: string; full_name: string | null; email: string | null }[]).map((a) => [a.id, a.full_name || a.email || a.id]));
  const base = localePath(locale, "/admin/audit");
  return (
    <>
      <PageTitle title={t("admin.auditLog")} text={`${t("common.total")}: ${count ?? 0}`} />
      <form method="get" action={base} role="search" className="mb-6 flex gap-2"><Input name="q" type="search" defaultValue={q} aria-label={t("common.search")} placeholder="startup.publish, news…" className="max-w-sm" /><Button type="submit" variant="outline">{t("common.search")}</Button></form>
      {logs.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-left text-muted"><tr>{[t("common.date"), t("admin.auditActor"), t("common.actions"), t("admin.auditObject")].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-4 py-3">{formatDateTime(l.created_at, locale)}</td>
                  <td className="px-4 py-3">{l.actor_id ? (names.get(l.actor_id) ?? "—") : "—"}</td>
                  <td className="px-4 py-3 font-medium">{l.action}</td>
                  <td className="px-4 py-3 text-muted">{l.entity}{l.entity_id ? ` · ${l.entity_id.slice(0, 40)}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : <EmptyState title={t("common.emptyTitle")} />}
      <Pagination page={page} total={count ?? 0} pageSize={PAGE_SIZE} basePath={base} query={{ q }} locale={locale} />
    </>
  );
}
