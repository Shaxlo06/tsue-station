import { CompetitionCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { listCompetitions } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/competitions", t("pages.competitionsTitle"), t("pages.competitionsText"));
}

export default async function CompetitionsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const items = await listCompetitions();
  return (
    <>
      <PageHeader eyebrow={t("nav.events")} title={t("pages.competitionsTitle")} text={t("pages.competitionsText")} />
      <Container className="space-y-6 py-14 md:py-20">
        {items.length ? items.map((c) => <CompetitionCard key={c.id} item={c} locale={locale} />) : <EmptyState title={t("common.emptyTitle")} text={t("common.emptyText")} />}
      </Container>
    </>
  );
}
