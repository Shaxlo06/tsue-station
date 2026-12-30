import { PageTitle } from "@/components/app/app-shell";
import { MediaItem, MediaUpload } from "@/components/app/media-library";
import { Card, EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { requirePagePermission } from "@/lib/auth/session";
import { listMedia, MEDIA_PAGE } from "@/lib/services/media";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export default async function AdminMedia({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "content.manage");
  const page = Math.max(1, Number(sp((await searchParams).page)) || 1);
  const { items, hasMore } = await listMedia(session, page);
  return (
    <>
      <PageTitle title={t("admin.menu.media")} text={t("admin.mediaText")} />
      <Card className="mb-6 p-6"><MediaUpload /></Card>
      {items.length ? <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((m) => <MediaItem key={m.path} path={m.path} url={m.url} info={`${Math.max(1, Math.round(m.size / 1024))} KB · ${formatDate(m.createdAt, locale)}`} />)}</ul> : <EmptyState title={t("common.emptyTitle")} />}
      <Pagination page={page} total={(page - 1) * MEDIA_PAGE + items.length + (hasMore ? 1 : 0)} pageSize={MEDIA_PAGE} basePath={localePath(locale, "/admin/media")} query={{}} locale={locale} />
    </>
  );
}
