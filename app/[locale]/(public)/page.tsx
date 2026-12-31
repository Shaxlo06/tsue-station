import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/landing/hero";
import { EcosystemSection } from "@/components/landing/ecosystem-section";
import { Journey } from "@/components/landing/journey";
import { Campus } from "@/components/landing/campus";
import { Exhibition } from "@/components/landing/exhibition";
import { Scene } from "@/components/world/scene";
import { WorldStage } from "@/components/world/world-stage";
import { Marquee } from "@/components/motion/marquee";
import { ScrollRow } from "@/components/motion/scroll-row";
import { CompetitionCard, EventCard, MentorCard, NewsCard, ProgramStateBadge, startupCardData } from "@/components/cards/cards";
import { Container, DemoBadge, SectionHeading } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getContentSection, listCompetitions, listEvents, listFeaturedProjects, listMentors, listNews, listPrograms, listProjects, type HeroContent, type IntroContent } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { APPLICANT_CATEGORIES, OPPORTUNITIES, type Opportunity, type OpportunityState } from "@/lib/constants";
import { cn } from "@/lib/utils";

const AREAS = [["university", "/about"], ["students", "/apply?category=student"], ["research", "/research"], ["mentors", "/mentors"], ["programs", "/programs"], ["competitions", "/competitions"], ["partners", "/partners"], ["investors", "/investors"]] as const;
const STAGES = ["idea", "team", "prototype", "incubation", "pilot", "investment"] as const;
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** Sections whose content the administrator has not published yet are left out instead of showing empty boxes. */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "uz";
  const t = getT(locale);
  const L = (p: string) => localePath(locale, p);
  const [picked, latest, programs, mentors, competitions, events, news, hero, intro, opportunityStates] = await Promise.all([
    listFeaturedProjects(5),
    listProjects({ pageSize: 24 }),
    listPrograms(6),
    listMentors(),
    listCompetitions(),
    listEvents("upcoming", 4),
    listNews(1, 8),
    getContentSection<HeroContent>("hero"),
    getContentSection<IntroContent>("intro"),
    getContentSection<Partial<Record<Opportunity, OpportunityState>>>("opportunities"),
  ]);
  const featured = picked.length ? picked : latest.items.slice(0, 5);
  const showcase = await Promise.all(featured.map(async (p) => ({ ...(await startupCardData(p, locale)), cover: p.cover_url ?? p.media_urls?.[0] ?? null })));
  const logos = latest.items.filter((p) => p.logo_url);
  const today = new Date().toISOString().slice(0, 10);
  const currentCompetitions = competitions.filter((c) => !(c.ends_at ?? c.registration_deadline) || (c.ends_at ?? c.registration_deadline)!.slice(0, 10) >= today).slice(0, 2);
  const opportunities = OPPORTUNITIES.map((key) => ({ key, state: opportunityStates?.[key] ?? "planned" })).filter((o) => o.state !== "hidden");
  const introImage = intro?.images?.[0];
  const more = (href: string) => (
    <Link href={L(href)} className="draw pb-1 text-sm font-semibold text-brand">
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
          images: hero?.images?.length ? hero.images : hero?.imageUrl ? [hero.imageUrl] : [],
        }}
        imageAlt={t("home.heroCaption")}
        primary={{ href: L("/apply"), label: t("home.heroCta") }}
        secondary={{ href: L("/startups"), label: t("home.heroCta2") }}
        scrollLabel={t("common.scroll")}
      />

      <section id="intro" className="scroll-mt-14 overflow-hidden py-9 md:py-12 lg:py-14">
        <Container>
          <Campus
            title={tr(intro?.title, locale) || t("home.introTitle")}
            text={tr(intro?.text, locale) || t("home.introText")}
            link={{ href: L("/about"), label: t("home.introLink") }}
            label={t("home.networkTitle")}
            areas={AREAS.map(([key, href]) => ({ key, href: L(href), title: t(`network.${key}.title`), text: t(`network.${key}.text`) }))}
          />
          {introImage ? (
            <div data-reveal="mask" className="relative mt-8 aspect-[21/9] w-full overflow-hidden rounded-2xl bg-tint">
              <Image src={introImage} alt="" fill sizes="(min-width: 1280px) 1230px, 100vw" className="pan-y object-cover" unoptimized={introImage.startsWith("/api/")} />
            </div>
          ) : null}
        </Container>
      </section>

      <section className="overflow-hidden bg-off-white py-9 md:py-12 lg:py-14">
        <Container>
          {showcase.length ? (
            <>
              <SectionHeading title={t("home.featuredTitle")} text={t("home.featuredText")} action={more("/startups")} />
              <Exhibition items={showcase} labels={{ previous: t("showcase.previous"), next: t("showcase.next"), group: t("home.featuredTitle"), open: t("common.learnMore") }} />
            </>
          ) : (
            <div className="grid items-center gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
              <div className="above">
                <h2 data-split="focus" className="display-lg">{t("home.firstTitle")}</h2>
                <p data-reveal="" style={d(100)} className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted md:text-base">{t("home.firstText")}</p>
                <Link data-magnetic="" href={L("/apply")} className={cn(buttonVariants({ size: "lg" }), "mt-6")}>{t("home.heroCta")}</Link>
              </div>
              <Scene name="launch" sizes="(min-width: 1024px) 56vw, 100vw" className="-mx-4 aspect-[1.66] sm:mx-0" />
            </div>
          )}
        </Container>
        {logos.length >= 4 ? (
          <Marquee hold seconds={logos.length * 6} className="marquee-fade mt-8">
            {logos.map((p) => (
              <Link key={p.id} href={L(`/startups/${p.slug}`)} className="shrink-0 px-8">
                <Image src={p.logo_url!} alt={p.name} width={180} height={72} className="h-12 w-auto max-w-44 object-contain transition-transform duration-300 hover:scale-110" unoptimized={p.logo_url!.startsWith("/api/")} />
              </Link>
            ))}
          </Marquee>
        ) : null}
      </section>

      <Journey
        title={t("home.lifecycleTitle")}
        text={t("home.lifecycleText")}
        stages={STAGES.map((k) => ({ title: t(`path.${k}.title`), text: t(`path.${k}.text`) }))}
        action={<Link data-magnetic="" href={L("/apply")} className={buttonVariants({ variant: "white", size: "lg" })}>{t("home.heroCta")}</Link>}
      />

      {programs.length ? (
        <section className="py-9 md:py-12 lg:py-14">
          <Container>
            <SectionHeading title={t("home.programsTitle")} text={t("home.programsText")} action={more("/programs")} />
            <ul className="border-t border-brand/25">
              {programs.map((p) => (
                <li key={p.id} data-reveal="" className="group relative grid gap-x-8 gap-y-3 border-b border-line py-5 transition-colors duration-300 hover:border-brand md:grid-cols-[1.1fr_1fr_auto] md:items-center md:py-6">
                  <h3 className="text-xl font-semibold leading-tight transition-[translate,color] duration-500 ease-[var(--ease)] group-hover:translate-x-3 group-hover:text-brand md:text-[22px]">
                    <Link href={L(`/programs/${p.slug}`)} className="after:absolute after:inset-0">{tr(p.title, locale)}</Link>
                  </h3>
                  <p className="text-[15px] leading-relaxed text-muted">{tr(p.summary, locale)}</p>
                  <div className="flex items-center gap-3">
                    <ProgramStateBadge state={p.application_state} locale={locale} />
                    {p.is_demo ? <DemoBadge /> : null}
                    <ArrowUpRight className="h-6 w-6 text-brand transition-transform duration-500 ease-[var(--ease)] group-hover:-translate-y-1 group-hover:translate-x-1" strokeWidth={1.5} aria-hidden />
                  </div>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {currentCompetitions.length || opportunities.length ? (
        <section className="bg-off-white py-9 md:py-12 lg:py-14">
          <Container>
            {currentCompetitions.length ? (
              <div className={opportunities.length ? "mb-10 md:mb-14" : undefined}>
                <SectionHeading title={t("home.challengesTitle")} text={t("home.challengesText")} action={more("/competitions")} />
                <div className="grid gap-5">
                  {currentCompetitions.map((c) => <div key={c.id} data-reveal=""><CompetitionCard item={c} locale={locale} /></div>)}
                </div>
              </div>
            ) : null}
            {opportunities.length ? (
              <>
                <SectionHeading title={t("home.opportunitiesTitle")} text={t("home.opportunitiesText")} />
                <ul className="bento">
                  {opportunities.map((o, i) => (
                    <li key={o.key} data-reveal="unfold" data-tone={o.key} style={d((i % 2) * 110)} className="bento-card">
                      <Scene name={o.key} sizes="(min-width: 768px) 60vw, 100vw" className="bento-art" />
                      <div className="above px-5 pb-5 md:px-6">
                        <span className="bento-state" data-on={o.state === "available"}>{t(`opportunities.${o.state}`)}</span>
                        <h3 className="mt-1.5 text-xl font-semibold leading-tight md:text-[22px]">{t(`opportunities.${o.key}.title`)}</h3>
                        <p className="mt-1 max-w-md text-muted text-[15px] leading-relaxed">{t(`opportunities.${o.key}.text`)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </Container>
        </section>
      ) : null}

      {events.length ? (
        <section className="py-9 md:py-12 lg:py-14">
          <Container>
            <SectionHeading title={t("home.eventsTitle")} action={more("/events")} />
            {events.map((e) => <div key={e.id} data-reveal=""><EventCard event={e} locale={locale} /></div>)}
          </Container>
        </section>
      ) : null}

      {mentors.length ? (
        <section className="border-t border-line py-9 md:py-12 lg:py-14">
          <Container>
            <SectionHeading title={t("home.mentorsTitle")} text={t("home.mentorsText")} action={more("/mentors")} />
            <ScrollRow label={t("home.mentorsTitle")}>
              <div className="flex gap-5">
                {mentors.slice(0, 12).map((m) => <div key={m.id} className="w-56 shrink-0 md:w-64"><MentorCard mentor={m} locale={locale} /></div>)}
              </div>
            </ScrollRow>
          </Container>
        </section>
      ) : null}

      {news.items.length ? (
        <section className="bg-off-white py-9 md:py-12 lg:py-14">
          <Container>
            <SectionHeading title={t("home.newsTitle")} action={more("/news")} />
            <ScrollRow label={t("home.newsTitle")}>
              <div className="flex gap-5">
                {news.items.map((n) => <div key={n.id} className="w-72 shrink-0"><NewsCard item={n} locale={locale} /></div>)}
              </div>
            </ScrollRow>
          </Container>
        </section>
      ) : null}

      <section data-cta="" className="on-dark bg-brand py-9 text-white md:py-12 lg:py-14">
        <Container className="above grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
          <h2 data-split="" className="display-lg">{t("home.ctaTitle")}</h2>
          <p data-reveal="" className="mt-3 max-w-sm text-[15px] text-white/80 md:text-base">{t("home.ctaText")}</p>
          </div>
          <ul className="border-t border-white/25">
            {APPLICANT_CATEGORIES.map((c) => (
              <li key={c} data-reveal="" className="border-b border-white/25">
                <Link href={L(`/apply?category=${c}`)} className="group grid items-center gap-x-8 gap-y-1 py-4 transition-[padding] duration-500 ease-[var(--ease)] hover:pl-3 md:grid-cols-[0.8fr_1.3fr_auto]">
                  <span className="text-lg font-semibold leading-tight transition-colors group-hover:text-accent">{t(`join.${c}.title`)}</span>
                  <span className="text-[15px] text-white/80">{t(`join.${c}.text`)}</span>
                  <span className="mt-2 inline-flex items-center gap-2 text-[13px] font-semibold md:mt-0">
                    {t("nav.apply")} <ArrowRight className="h-5 w-5 transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-2" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <EcosystemSection locale={locale} />
      <WorldStage />
    </>
  );
}
