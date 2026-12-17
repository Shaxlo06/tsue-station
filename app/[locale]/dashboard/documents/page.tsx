import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { Card, EmptyState } from "@/components/ui/misc";
import { requirePageSession } from "@/lib/auth/session";
import { listDocumentsForApplicant } from "@/lib/services/documents";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function Documents({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale);
  const docs = await listDocumentsForApplicant(session.id);
  return (
    <>
      <PageTitle title={t("dashboard.documents")} text={t("dashboard.documentsText")} />
      {docs.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><tr><th className="px-5 py-3 font-medium">{t("dashboard.file")}</th><th className="px-5 py-3 font-medium">{t("common.category")}</th><th className="px-5 py-3 font-medium">{t("apply.projectName")}</th><th className="px-5 py-3 font-medium">{t("common.date")}</th></tr></thead>
            <tbody className="divide-y divide-line">
              {docs.map((d) => (
                <tr key={d.id}>
                  <td className="px-5 py-3"><a href={`/api/documents/${d.id}`} className="text-brand underline">{d.file_name}</a> <span className="text-xs text-muted">({Math.ceil(d.size_bytes / 1024)} KB)</span></td>
                  <td className="px-5 py-3">{t(`docKinds.${d.kind}`)}</td>
                  <td className="px-5 py-3"><Link href={localePath(locale, `/dashboard/projects/${d.application_id}`)} className="hover:underline">{d.application?.project_name || d.application?.reference_no}</Link></td>
                  <td className="px-5 py-3 text-muted">{formatDate(d.created_at, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : <EmptyState title={t("dashboard.noDocuments")} />}
    </>
  );
}
