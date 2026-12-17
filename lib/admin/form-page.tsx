import { notFound } from "next/navigation";
import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { ResourceForm } from "@/components/app/resource-form";
import { Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { getResource } from "@/lib/admin/resources";
import { getResourceRow } from "@/lib/services/cms";
import { saveResourceAction } from "@/app/actions/admin";
import { adminDb } from "@/lib/db";
import { getT } from "@/lib/i18n/messages";
import { localePath, type Locale } from "@/lib/i18n/config";

/** Shared server component for /admin/r/[resource]/new and /admin/r/[resource]/[id]. */
export async function ResourceFormPage({ locale, resource, id }: { locale: Locale; resource: string; id: string | null }) {
  const def = getResource(resource);
  if (!def || def.readOnly) notFound();
  const t = getT(locale);
  const session = await requirePagePermission(locale, def.permission);
  const row = id ? await getResourceRow(session, def, id) : null;
  if (id && !row) notFound();
  const needsProjects = def.fields.some((f) => f.type === "project");
  const { data: projects } = needsProjects ? await adminDb().from("projects").select("id,name").order("name", { ascending: true }) : { data: [] };
  return (
    <>
      <Link href={localePath(locale, `/admin/r/${resource}`)} className="text-sm text-muted hover:text-ink">← {t(def.title)}</Link>
      <PageTitle title={id ? t("common.edit") : t("admin.newRecord")} text={t(def.title)} />
      {row?.is_demo ? <p className="mb-4 rounded-lg bg-amber-soft p-3 text-sm">{t("common.demoNotice")}</p> : null}
      <Card className="p-6">
        <ResourceForm resource={resource} fields={def.fields} row={row} action={saveResourceAction.bind(null, resource, id)} projects={(projects ?? []) as { id: string; name: string }[]} />
      </Card>
    </>
  );
}
