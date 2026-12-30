import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/landing/hero";
import { EcosystemNetwork } from "@/components/landing/network";
import { EcosystemSection } from "@/components/landing/ecosystem-section";
import { Journey } from "@/components/landing/journey";
import { Marquee } from "@/components/motion/marquee";
import { WaveField } from "@/components/motion/wave-field";
import { ScrollRow } from "@/components/motion/scroll-row";
import { CompetitionCard, EventCard, MentorCard, NewsCard, ProgramStateBadge, ProjectCard } from "@/components/cards/cards";
import { Badge, Container, DemoBadge, SectionHeading } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getContentSection, listCompetitions, listEvents, listFeaturedProjects, listMentors, listNews, listPrograms, listProjects, type HeroContent, type IntroContent } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { APPLICANT_CATEGORIES, OPPORTUNITIES, type Opportunity, type OpportunityState } from "@/lib/constants";
import { cn } from "@/lib/utils";

const NETWORK = [["students", "/apply?category=student"], ["research", "/research"], ["mentors", "/mentors"], ["programs", "/programs"], ["competitions", "/competitions"], ["partners", "/partners"], ["investors", "/investors"]] as const;
const WORDS = ["w1", "w2", "w3", "w4", "w5", "w6"] as const;
const STAGES = ["idea", "team", "prototype", "incubation", "pilot", "investment"] as const;
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** Sections whose content the administrator has not published yet are left out instead of showing empty boxes. */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "uz";
  const t = getT(locale);
  const L = (p: string) => localePath(locale, p);
  const [picked, latest, programs, mentors, competitions, events, news, hero, intro, opportunityStates] = await Promise.all([
    listFeaturedProjects(9),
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
  const featured = picked.length ? picked : latest.items.slice(0, 6);
  const logos = latest.items.filter((p) => p.logo_url);
  const today = new Date().toISOString().slice(0, 10);
  const currentCompetitions = competitions.filter((c) => !(c.ends_at ?? c.registration_deadline) || (c.ends_at ?? c.registration_deadline)!.slice(0, 10) >= today).slice(0, 2);
  const opportunities = OPPORTUNITIES.map((key) => ({ key, state: opportunityStates?.[key] ?? "planned" })).filter((o) => o.state !== "hidden");
  const introImage = intro?.images?.[0];
  const more = (href: string) => (
    <Link href={L(href)} className="draw pb-1 text-sm font-bold text-brand">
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

      <div className="border-b border-line py-4" aria-hidden>
        <Marquee seconds={46}>
          {WORDS.map((w) => (
            <span key={w} className="flex items-center whitespace-nowrap text-lg font-semibold text-brand md:text-xl">
              {t(`marquee.${w}`)}
              <Image src="/brand/logo-header.png" alt="" width={28} height={28} className="mx-7 h-6 w-6 md:mx-10" />
            </span>
          ))}
        </Marquee>
      </div>

      <section id="intro" className="scroll-mt-14 overflow-hidden py-16 md:py-24">
        <Container className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[1fr_minmax(0,500px)]">
          <div>
            <h2 data-split="" className="display-lg max-w-xl">{tr(intro?.title, locale) || t("home.introTitle")}</h2>
            <p data-reveal="" style={d(100)} className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted md:text-base">{tr(intro?.text, locale) || t("home.introText")}</p>
            <Link data-reveal="" style={d(180)} href={L("/about")} className="group mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand">
              <span className="draw">{t("home.introLink")}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            {introImage ? (
              <div data-reveal="mask" className="relative mt-9 aspect-[16/9] w-full max-w-xl overflow-hidden rounded-2xl bg-tint">
                <Image src={introImage} alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="pan-y object-cover" unoptimized={introImage.startsWith("/api/")} />
              </div>
            ) : null}
          </div>
          <EcosystemNetwork label={t("home.networkTitle")} center={t("home.networkCenter")} more={t("common.learnMore")} nodes={NETWORK.map(([key, href]) => ({ key, href: L(href), title: t(`network.${key}.title`), text: t(`network.${key}.text`) }))} />
        </Container>
      </section>

      <section className="overflow-hidden border-t border-line py-16 md:py-20">
        <Container>
          {featured.length ? (
            <>
              <SectionHeading title={t("home.featuredTitle")} text={t("home.featuredText")} action={more("/startups")} />
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featured.map((p, i) => (
                  <div key={p.id} data-reveal="" style={d((i % 3) * 90)}>
                    <ProjectCard project={p} locale={locale} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <h2 data-split="" className="display-lg">{t("home.firstTitle")}</h2>
                <p data-reveal="" style={d(100)} className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted md:text-base">{t("home.firstText")}</p>
                <Link data-magnetic="" href={L("/apply")} className={cn(buttonVariants({ size: "lg" }), "mt-8")}>{t("home.heroCta")}</Link>
              </div>
              <div data-loop="" className="relative mx-auto h-72 w-full max-w-md" aria-hidden>
                {[["left-0 top-0", "-3deg", "8s", "bg-tint"], ["right-0 top-20", "2deg", "10s", "bg-sky-soft"], ["left-8 bottom-0", "-1deg", "12s", "bg-lavender"]].map(([pos, turn, time, tone]) => (
                  <div key={pos} className={cn("float absolute grid h-32 w-[78%] grid-cols-[72px_1fr] items-center gap-4 rounded-2xl border border-brand/15 bg-white p-5", pos)} style={{ "--turn": turn, "--float-time": time } as React.CSSProperties}>
                    <span className={cn("h-16 w-16 rounded-xl", tone)} />
                    <span className="space-y-2.5"><span className="block h-4 w-2/3 rounded-full bg-brand/20" /><span className="block h-2.5 rounded-full bg-line" /><span className="block h-2.5 w-4/5 rounded-full bg-line" /></span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Container>
        {logos.length >= 4 ? (
          <Marquee hold seconds={logos.length * 6} className="marquee-fade mt-16">
            {logos.map((p) => (
              <Link key={p.id} href={L(`/startups/${p.slug}`)} className="shrink-0 px-8">
                <Image src={p.logo_url!} alt={p.name} width={180} height={72} className="h-14 w-auto max-w-44 object-contain opacity-60 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0" unoptimized={p.logo_url!.startsWith("/api/")} />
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
        <section className="py-16 md:py-20">
          <Container>
            <SectionHeading title={t("home.programsTitle")} text={t("home.programsText")} action={more("/programs")} />
            <ul className="border-t border-brand/25">
              {programs.map((p) => (
                <li key={p.id} data-reveal="" className="group relative grid gap-x-8 gap-y-3 border-b border-line py-5 transition-colors duration-300 hover:border-brand md:grid-cols-[1.1fr_1fr_auto] md:items-center md:py-6">
                  <h3 className="text-xl font-bold leading-tight transition-[translate,color] duration-500 ease-[var(--ease)] group-hover:translate-x-3 group-hover:text-brand md:text-[22px]">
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
        <section className="bg-off-white py-16 md:py-20">
          <Container>
            {currentCompetitions.length ? (
              <div className={opportunities.length ? "mb-16 md:mb-20" : undefined}>
                <SectionHeading title={t("home.challengesTitle")} text={t("home.challengesText")} action={more("/competitions")} />
                <div className="grid gap-5">
                  {currentCompetitions.map((c) => <div key={c.id} data-reveal=""><CompetitionCard item={c} locale={locale} /></div>)}
                </div>
              </div>
            ) : null}
            {opportunities.length ? (
              <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.6fr]">
                <div className="lg:sticky lg:top-32 lg:self-start">
                  <SectionHeading title={t("home.opportunitiesTitle")} text={t("home.opportunitiesText")} className="mb-0 md:mb-0" />
                </div>
                <ul className="border-t border-brand/20">
                  {opportunities.map((o) => (
                    <li key={o.key} data-reveal="" className="grid gap-x-6 gap-y-1 border-b border-brand/20 py-4 sm:grid-cols-[1fr_auto]">
                      <h3 className="text-lg font-bold leading-tight">{t(`opportunities.${o.key}.title`)}</h3>
                      <Badge tone={o.state === "available" ? "brand" : "neutral"} className="justify-self-start bg-white sm:row-span-2 sm:self-center">{t(`opportunities.${o.state}`)}</Badge>
                      <p className="text-[15px] text-muted">{t(`opportunities.${o.key}.text`)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Container>
        </section>
      ) : null}

      {events.length ? (
        <section className="py-16 md:py-20">
          <Container>
            <SectionHeading title={t("home.eventsTitle")} action={more("/events")} />
            {events.map((e) => <div key={e.id} data-reveal=""><EventCard event={e} locale={locale} /></div>)}
          </Container>
        </section>
      ) : null}

      {mentors.length ? (
        <section className="border-t border-line py-16 md:py-20">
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
        <section className="bg-off-white py-16 md:py-20">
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

      <section className="on-dark relative isolate overflow-hidden bg-brand py-16 text-white md:py-24">
        <WaveField className="absolute inset-0 -z-10 h-full w-full" />
        <Container className="grid gap-x-16 gap-y-9 lg:grid-cols-[1fr_1.5fr]">
          <div>
          <h2 data-split="" className="display-lg">{t("home.ctaTitle")}</h2>
          <p data-reveal="" className="mt-3 max-w-sm text-[15px] text-white/80 md:text-base">{t("home.ctaText")}</p>
          </div>
          <ul className="border-t border-white/25">
            {APPLICANT_CATEGORIES.map((c) => (
              <li key={c} data-reveal="" className="border-b border-white/25">
                <Link href={L(`/apply?category=${c}`)} className="group grid items-center gap-x-8 gap-y-1 py-4 transition-[padding] duration-500 ease-[var(--ease)] hover:pl-3 md:grid-cols-[0.8fr_1.3fr_auto]">
                  <span className="text-lg font-bold leading-tight transition-colors group-hover:text-accent">{t(`join.${c}.title`)}</span>
                  <span className="text-[15px] text-white/80">{t(`join.${c}.text`)}</span>
                  <span className="mt-2 inline-flex items-center gap-2 text-[13px] font-bold md:mt-0">
                    {t("nav.apply")} <ArrowRight className="h-5 w-5 transition-transform duration-500 ease-[var(--ease)] group-hover:translate-x-2" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <EcosystemSection locale={locale} />
    </>
  );
}
