import { MentorCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { listMentors } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/mentors", t("pages.mentorsTitle"), t("pages.mentorsText"));
}

export default async function MentorsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const mentors = await listMentors();
  return (
    <>
      <PageHeader eyebrow={t("nav.mentorship")} title={t("pages.mentorsTitle")} text={t("pages.mentorsText")} />
      <Container className="py-14 md:py-20">
        {mentors.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{mentors.map((m) => <MentorCard key={m.id} mentor={m} locale={locale} />)}</div>
        ) : (
          <EmptyState title={t("common.emptyTitle")} text={t("common.emptyText")} />
        )}
      </Container>
    </>
  );
}
