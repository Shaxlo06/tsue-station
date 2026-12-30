import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Hero } from "@/components/landing/hero";
import { Stats } from "@/components/landing/stats";
import { CompetitionCard, EventCard, MentorCard, NewsCard, ProgramStateBadge, ProjectCard } from "@/components/cards/cards";
import { Badge, Container, DemoBadge, EmptyState, SectionHeading } from "@/components/ui/misc";
import { getContentSection, getStats, listCompetitions, listEvents, listFeaturedProjects, listMentors, listNews, listPartners, listPrograms, type HeroContent } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { APPLICANT_CATEGORIES, OPPORTUNITIES, type Opportunity, type OpportunityState } from "@/lib/constants";
import { safeExternalUrl } from "@/lib/utils";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "uz";
  const t = getT(locale);
  const L = (p: string) => localePath(locale, p);
  const [stats, featured, programs, partners, mentors, competitions, events, news, hero, opportunityStates] = await Promise.all([
    getStats(),
    listFeaturedProjects(9),
    listPrograms(6),
    listPartners(),
    listMentors(),
    listCompetitions(),
    listEvents("upcoming", 3),
    listNews(1, 3),
    getContentSection<HeroContent>("hero"),
    getContentSection<Partial<Record<Opportunity, OpportunityState>>>("opportunities"),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const currentCompetitions = competitions.filter((c) => !(c.ends_at ?? c.registration_deadline) || (c.ends_at ?? c.registration_deadline)!.slice(0, 10) >= today).slice(0, 2);
  // Nothing is advertised as available until an administrator confirms it in Admin → Site content.
  const opportunities = OPPORTUNITIES.map((key) => ({ key, state: opportunityStates?.[key] ?? "planned" })).filter((o) => o.state !== "hidden");
  const more = (href: string) => (
    <Link href={L(href)} className="more-link">
      {t("common.viewAll")}
    </Link>
  );

  return (
    <>
      <Hero
        content={{
          title1: tr(hero?.title1, locale) || t("home.heroTitle1"),
          title2: tr(hero?.title2, locale) || t("home.heroTitle2"),
          text: tr(hero?.text, locale) || t("home.heroText"),
          imageUrl: hero?.imageUrl || null,
        }}
        imageAlt={t("home.heroCaption")}
        primary={{ href: L("/apply"), label: t("home.heroCta") }}
        secondary={{ href: L("/startups"), label: t("home.heroCta2") }}
      />
      <Stats
        locale={locale}
        note={t("home.statsNote")}
        items={[
          { value: stats.startups, label: t("home.statsStartups") },
          { value: stats.active, label: t("home.statsActive") },
          { value: stats.participants, label: t("home.statsParticipants") },
          { value: stats.mentors, label: t("home.statsMentors") },
          { value: stats.partners, label: t("home.statsPartners") },
          { value: stats.completed, label: t("home.statsCompleted") },
        ]}
      />

      <section className="py-14 md:py-20">
        <Container>
          <SectionHeading title={t("home.featuredTitle")} text={t("home.featuredText")} action={more("/startups")} />
          {featured.length ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <ProjectCard key={p.id} project={p} locale={locale} />
              ))}
            </div>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.featuredEmpty")} />
          )}
        </Container>
      </section>

      <section className="bg-off-white py-14 md:py-20">
        <Container>
          <SectionHeading title={t("home.programsTitle")} text={t("home.programsText")} action={more("/programs")} />
          {programs.length ? (
            <ul className="grid gap-px overflow-hidden rounded-[32px] border border-line bg-line md:grid-cols-2 lg:grid-cols-3">
              {programs.map((p) => (
                <li key={p.id} className="group relative flex min-h-52 flex-col bg-white p-7">
                  <div className="mb-4 flex items-center gap-2">
                    <ProgramStateBadge state={p.application_state} locale={locale} />
                    {p.is_demo ? <DemoBadge /> : null}
                  </div>
                  <h3 className="font-display text-3xl font-black uppercase leading-none">
                    <Link href={L(`/programs/${p.slug}`)} className="after:absolute after:inset-0 group-hover:text-brand">
                      {tr(p.title, locale)}
                    </Link>
                  </h3>
                  {tr(p.summary, locale) ? <p className="mt-3 line-clamp-3 text-muted">{tr(p.summary, locale)}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.programsEmpty")} className="bg-white" />
          )}
        </Container>
      </section>

      {opportunities.length ? (
        <section className="py-14 md:py-20">
          <Container>
            <SectionHeading title={t("home.opportunitiesTitle")} text={t("home.opportunitiesText")} />
            <ul className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
              {opportunities.map((o) => (
                <li key={o.key} className="border-t border-line py-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold">{t(`opportunities.${o.key}.title`)}</h3>
                    <Badge tone={o.state === "available" ? "brand" : "neutral"}>{t(`opportunities.${o.state}`)}</Badge>
                  </div>
                  <p className="mt-2 text-muted">{t(`opportunities.${o.key}.text`)}</p>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <section className="border-t border-line py-14 md:py-20">
        <Container>
          <SectionHeading title={t("home.challengesTitle")} text={t("home.challengesText")} action={more("/competitions")} />
          {currentCompetitions.length ? (
            <div className="grid gap-6">
              {currentCompetitions.map((c) => (
                <CompetitionCard key={c.id} item={c} locale={locale} />
              ))}
            </div>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.challengesEmpty")} />
          )}
        </Container>
      </section>

      <section className="bg-off-white py-14 md:py-20">
        <Container>
          <SectionHeading title={t("home.mentorsTitle")} text={t("home.mentorsText")} action={more("/mentors")} />
          {mentors.length ? (
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {mentors.slice(0, 4).map((m) => (
                <MentorCard key={m.id} mentor={m} locale={locale} />
              ))}
            </div>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.mentorsEmpty")} className="bg-white" />
          )}
        </Container>
      </section>

      <section className="py-14 md:py-20">
        <Container>
          <SectionHeading title={t("home.partnersTitle")} action={more("/partners")} />
          {partners.length ? (
            <ul className="grid grid-cols-2 items-center gap-x-10 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
              {partners.map((p) => {
                const url = safeExternalUrl(p.website);
                const logo = p.logo_url ? <Image src={p.logo_url} alt={p.name} width={180} height={72} className="max-h-16 w-auto object-contain" unoptimized={p.logo_url.startsWith("/api/")} /> : <span className="text-center font-bold text-muted">{p.name}</span>;
                return (
                  <li key={p.id} className="flex min-h-20 flex-col items-center justify-center gap-2">
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {logo}
                      </a>
                    ) : (
                      logo
                    )}
                    {p.is_demo ? <DemoBadge /> : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.partnersEmpty")} />
          )}
        </Container>
      </section>

      <section className="border-t border-line py-14 md:py-20">
        <Container>
          <SectionHeading title={t("home.newsTitle")} action={more("/news")} />
          {news.items.length ? (
            <div className="grid gap-8 md:grid-cols-3">
              {news.items.map((n) => (
                <NewsCard key={n.id} item={n} locale={locale} />
              ))}
            </div>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.newsEmpty")} />
          )}
          <div className="mt-14">
            <SectionHeading title={t("home.eventsTitle")} action={more("/events")} className="mb-2" />
            {events.length ? events.map((e) => <EventCard key={e.id} event={e} locale={locale} />) : <EmptyState title={t("common.emptyTitle")} text={t("home.eventsEmpty")} className="mt-6" />}
          </div>
        </Container>
      </section>

      <section className="on-dark bg-brand py-16 text-white md:py-24">
        <Container>
          <h2 className="display-lg">{t("home.ctaTitle")}</h2>
          <p className="mt-4 max-w-2xl text-lg">{t("home.ctaText")}</p>
          <ul className="mt-10 grid border-t border-white/25 md:grid-cols-2 lg:grid-cols-4">
            {APPLICANT_CATEGORIES.map((c) => (
              <li key={c} className="border-b border-white/25 lg:border-b-0 lg:border-r lg:px-6 lg:first:pl-0 lg:last:border-r-0">
                <Link href={L(`/apply?category=${c}`)} className="group flex h-full flex-col justify-between gap-6 py-6">
                  <span className="font-display text-3xl font-black uppercase leading-none">{t(`join.${c}.title`)}</span>
                  <span>
                    <span className="block text-white/85">{t(`join.${c}.text`)}</span>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold uppercase">
                      {t("nav.apply")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
