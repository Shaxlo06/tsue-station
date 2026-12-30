import { EventCard, ProgramCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader, SectionHeading } from "@/components/ui/misc";
import { listEvents, listPrograms } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

const LEARNING_EVENTS = ["masterclass", "seminar"];

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/academy", t("pages.academyTitle"), t("pages.academyText"));
}

/** Programs with the category "academy" plus upcoming masterclasses and seminars. */
export default async function AcademyPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const [programs, events] = await Promise.all([listPrograms(), listEvents("upcoming")]);
  const courses = programs.filter((p) => p.category?.toLowerCase() === "academy");
  const lessons = events.filter((e) => LEARNING_EVENTS.includes(e.event_type));
  return (
    <>
      <PageHeader title={t("pages.academyTitle")} text={t("pages.academyText")} />
      <Container className="space-y-16 pt-6 pb-20">
        <section>
          <SectionHeading title={t("pages.academyPrograms")} />
          {courses.length ? <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{courses.map((p) => <ProgramCard key={p.id} program={p} locale={locale} />)}</div> : <EmptyState title={t("common.emptyTitle")} text={t("home.programsEmpty")} />}
        </section>
        <section>
          <SectionHeading title={t("pages.academyEvents")} />
          {lessons.length ? lessons.map((e) => <EventCard key={e.id} event={e} locale={locale} />) : <EmptyState title={t("common.emptyTitle")} text={t("home.eventsEmpty")} />}
        </section>
      </Container>
    </>
  );
}
