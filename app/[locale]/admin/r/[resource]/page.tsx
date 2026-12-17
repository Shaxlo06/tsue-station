import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/app/app-shell";
import { ActionButton } from "@/components/app/action-button";
import { Badge, Card, EmptyState } from "@/components/ui/misc";
import { Input } from "@/components/ui/form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requirePagePermission } from "@/lib/auth/session";
import { getResource } from "@/lib/admin/resources";
import { displayValue } from "@/lib/admin/display";
import { listResource } from "@/lib/services/cms";
import { deleteResourceAction } from "@/app/actions/admin";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export default async function ResourceList({ params, searchParams }: PageProps<{ resource: string }>) {
  const locale = await resolveLocale(params);
  const { resource } = await params;
  const def = getResource(resource);
  if (!def) notFound();
  const t = getT(locale);
  const session = await requirePagePermission(locale, def.permission);
  const q = await searchParams;
  const query = sp(q.q);
  const res = await listResource(session, def, { q: query, page: Number(sp(q.page)) || 1 });
  const base = localePath(locale, `/admin/r/${resource}`);
  const labelOf = (name: string) => {
    const f = def.fields.find((x) => x.name === name);
    const l = f?.label ?? name;
    if (t.has(l)) return t(l);
    const k = `admin.fields.${l.toLowerCase().replace(/[^a-z]+/g, "_").replace(/^_|_$/g, "")}`;
    return t.has(k) ? t(k) : l;
  };
  const canEdit = !def.readOnly;
  return (
    <>
      <PageTitle title={t(def.title)} text={`${t("common.total")}: ${res.total}`} actions={canEdit && def.allowCreate !== false ? <Link href={`${base}/new`} className={buttonVariants({})}>{t("admin.newRecord")}</Link> : null} />
      <form method="get" action={base} className="mb-6 flex gap-2" role="search">
        <label htmlFor="rq" className="sr-only">{t("common.search")}</label>
        <Input id="rq" name="q" type="search" defaultValue={query} placeholder={t("common.searchPlaceholder")} className="max-w-sm" />
        <Button type="submit" variant="outline">{t("common.search")}</Button>
      </form>
      {res.rows.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <tr>{def.list.map((c) => <th key={c} className="px-4 py-3 font-medium">{labelOf(c)}</th>)}<th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {res.rows.map((row) => {
                const id = String(row.id);
                return (
                  <tr key={id} className="hover:bg-off-white">
                    {def.list.map((c, i) => (
                      <td key={c} className="px-4 py-3">
                        {i === 0 && canEdit ? <Link href={`${base}/${id}`} className="font-medium text-brand hover:underline">{displayValue(def.fields.find((f) => f.name === c), row[c], t, locale)}</Link> : displayValue(def.fields.find((f) => f.name === c), row[c], t, locale)}
                        {i === 0 && row.is_demo ? <Badge tone="amber" className="ml-2">{t("common.demo")}</Badge> : null}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">{canEdit ? <ActionButton action={deleteResourceAction.bind(null, resource, id)} label={t("common.delete")} variant="danger" confirm={t("admin.confirmDelete")} /> : null}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : <EmptyState title={t("common.emptyTitle")} text={canEdit ? t("admin.emptyResource") : undefined} />}
      <Pagination page={res.page} total={res.total} pageSize={res.pageSize} basePath={base} query={{ q: query }} locale={locale} />
    </>
  );
}
