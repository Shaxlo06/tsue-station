import { NewsCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { listNews } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/news", t("pages.newsTitle"), t("pages.newsText"));
}

export default async function NewsPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const page = Math.max(1, Number(sp((await searchParams).page)) || 1);
  const news = await listNews(page, 9);
  return (
    <>
      <PageHeader eyebrow="TSUE STATION" title={t("pages.newsTitle")} text={t("pages.newsText")} />
      <Container className="py-14 md:py-20">
        {news.items.length ? <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{news.items.map((n) => <NewsCard key={n.id} item={n} locale={locale} />)}</div> : <EmptyState title={t("common.emptyTitle")} text={t("home.newsEmpty")} />}
        <Pagination page={news.page} total={news.total} pageSize={news.pageSize} basePath={localePath(locale, "/news")} query={{}} locale={locale} />
      </Container>
    </>
  );
}
