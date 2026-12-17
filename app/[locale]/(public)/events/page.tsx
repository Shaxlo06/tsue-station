import { EventCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { listEvents } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/events", t("pages.eventsTitle"), t("pages.eventsText"));
}

export default async function EventsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const [upcoming, past] = await Promise.all([listEvents("upcoming"), listEvents("past", 12)]);
  return (
    <>
      <PageHeader eyebrow="TSUE STATION" title={t("pages.eventsTitle")} text={t("pages.eventsText")} />
      <Container className="grid gap-16 py-14 md:py-20 lg:grid-cols-2">
        <section>
          <h2 className="display-md mb-6">{t("pages.eventsUpcoming")}</h2>
          {upcoming.length ? upcoming.map((e) => <EventCard key={e.id} event={e} locale={locale} />) : <EmptyState title={t("common.emptyTitle")} text={t("home.eventsEmpty")} />}
        </section>
        <section>
          <h2 className="display-md mb-6 text-muted">{t("pages.eventsPast")}</h2>
          {past.length ? past.map((e) => <EventCard key={e.id} event={e} locale={locale} />) : <EmptyState title={t("common.emptyTitle")} />}
        </section>
      </Container>
    </>
  );
}
