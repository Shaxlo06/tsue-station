import { PageTitle } from "@/components/app/app-shell";
import { UserRoles } from "@/components/app/user-roles";
import { Badge, Card } from "@/components/ui/misc";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requirePagePermission } from "@/lib/auth/session";
import { assignableRoles, can } from "@/lib/auth/permissions";
import { listUsers } from "@/lib/services/users";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";
import { ROLES } from "@/lib/constants";

export default async function AdminUsers({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "users.view");
  const q = await searchParams;
  const f = { q: sp(q.q), role: sp(q.role) };
  const page = Number(sp(q.page)) || 1;
  const res = await listUsers(session, f.q, f.role, page);
  const assignable = can(session.roles, "users.manage_roles") ? assignableRoles(session.roles) : [];
  const base = localePath(locale, "/admin/users");
  return (
    <>
      <PageTitle title={t("admin.users")} text={t("admin.usersText")} />
      <form method="get" action={base} className="mb-6 flex flex-wrap gap-2">
        <label htmlFor="uq" className="sr-only">{t("common.search")}</label>
        <Input id="uq" name="q" type="search" defaultValue={f.q} placeholder={t("admin.searchUsers")} className="max-w-xs" />
        <label htmlFor="ur" className="sr-only">{t("admin.rolesLabel")}</label>
        <Select id="ur" name="role" defaultValue={f.role ?? ""} className="max-w-[220px]"><option value="">{t("admin.rolesLabel")}: {t("common.all")}</option>{ROLES.map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</Select>
        <Button type="submit" variant="outline">{t("common.filters")}</Button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3 font-medium">{t("forms.fullName")}</th><th className="px-4 py-3 font-medium">{t("apply.category")}</th><th className="px-4 py-3 font-medium">{t("admin.rolesLabel")}</th><th className="px-4 py-3 font-medium">{t("common.date")}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {res.items.map((u) => (
              <tr key={u.id} className={u.is_active ? "" : "opacity-60"}>
                <td className="px-4 py-3"><p className="font-medium">{u.full_name || "—"}{!u.is_active ? <Badge tone="red" className="ml-2">{t("admin.inactive")}</Badge> : null}</p><p className="text-xs text-muted">{u.email}</p></td>
                <td className="px-4 py-3">{u.applicant_category ? t(`categories.${u.applicant_category}`) : "—"}</td>
                <td className="px-4 py-3"><UserRoles userId={u.id} roles={u.roles} assignable={assignable} active={u.is_active} self={u.id === session.id} /></td>
                <td className="px-4 py-3 text-muted">{formatDate(u.created_at, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-3 text-xs text-muted">{t("admin.rolesPolicy")}</p>
      <Pagination page={page} total={res.total} pageSize={25} basePath={base} query={f} locale={locale} />
    </>
  );
}
