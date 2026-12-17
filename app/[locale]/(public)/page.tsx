import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/landing/hero";
import { Stats } from "@/components/landing/stats";
import { Carousel } from "@/components/landing/carousel";
import { Lifecycle } from "@/components/landing/lifecycle";
import { EventCard, NewsCard, ProgramCard, ProjectCard } from "@/components/cards/cards";
import { Container, DemoBadge, EmptyState, SectionHeading } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getContentSection, getStats, listEvents, listFeaturedProjects, listNews, listPartners, listPrograms, type HeroContent } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";
import { APPLICANT_CATEGORIES, STREAM_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "uz";
  const t = getT(locale);
  const L = (p: string) => localePath(locale, p);
  const [stats, featured, programs, partners, events, news, hero] = await Promise.all([
    getStats(),
    listFeaturedProjects(10),
    listPrograms(5),
    listPartners(),
    listEvents("upcoming", 4),
    listNews(1, 3),
    getContentSection<HeroContent>("hero"),
  ]);

  const heroContent = {
    label: tr(hero?.label, locale) || t("home.heroLabel"),
    title1: tr(hero?.title1, locale) || t("home.heroTitle1"),
    title2: tr(hero?.title2, locale) || t("home.heroTitle2"),
    text: tr(hero?.text, locale) || t("home.heroText"),
    imageUrl: hero?.imageUrl || null,
  };

  const streamLinks: Record<string, string> = { student: "/startups?category=student", staff: "/startups?category=staff", researcher: "/research", partner: "/startups?category=partner" };
  const benefits = ["mentorship", "investment", "research", "integration", "community", "monitoring"] as const;

  return (
    <>
      <Hero content={heroContent} />
      <Stats stats={stats} />

      {/* Four innovation streams */}
      <section className="py-24 md:py-32" aria-labelledby="streams-title">
        <Container>
          <div className="mb-14 max-w-3xl">
            <h2 id="streams-title" className="display-lg">
              {t("home.streamsTitle")}
            </h2>
            <p className="mt-5 text-lg text-muted">{t("home.streamsText")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {APPLICANT_CATEGORIES.map((cat, i) => (
              <Link key={cat} href={L(streamLinks[cat])} className={cn("group relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-3xl p-8 transition-transform md:p-10", STREAM_STYLES[cat].bg)}>
                <div>
                  <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-ink/50">0{i + 1}</span>
                  <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{t(`streams.${cat}.title`)}</h3>
                  <ul className="mt-6 space-y-1.5 text-ink/75">
                    {t.list(`streams.${cat}.items`).map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className={cn("h-1.5 w-1.5 rounded-full", STREAM_STYLES[cat].dot)} aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <span className="mt-8 inline-flex items-center gap-2 font-medium">
                  {t(`streams.${cat}.cta`)}
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white transition-transform group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Featured startups */}
      <section className="bg-off-white py-24 md:py-32" aria-labelledby="featured-title">
        <Container>
          <SectionHeading
            title={t("home.featuredTitle")}
            text={t("home.featuredText")}
            action={
              <Link href={L("/startups")} className={buttonVariants({ variant: "outline" })}>
                {t("home.featuredAll")} <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          {featured.length ? (
            <Carousel label={t("home.featuredTitle")}>
              {featured.map((p) => (
                <ProjectCard key={p.id} project={p} locale={locale} />
              ))}
            </Carousel>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.featuredEmpty")} />
          )}
        </Container>
      </section>

      {/* Programs */}
      <section className="py-24 md:py-32" aria-labelledby="programs-title">
        <Container>
          <SectionHeading
            title={t("home.programsTitle")}
            text={t("home.programsText")}
            action={
              <Link href={L("/programs")} className={buttonVariants({ variant: "outline" })}>
                {t("home.programsAll")} <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          {programs.length ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
              {programs.map((p, i) => (
                <div key={p.id} className={i < 2 ? "lg:col-span-3" : "lg:col-span-2"}>
                  <ProgramCard program={p} locale={locale} large={i < 2} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("common.emptyText")} />
          )}
        </Container>
      </section>

      {/* Benefits — alternating editorial rows */}
      <section className="border-t border-line py-24 md:py-32" aria-labelledby="benefits-title">
        <Container>
          <h2 id="benefits-title" className="display-lg mb-16 max-w-3xl">
            {t("home.benefitsTitle")}
          </h2>
          <div className="space-y-6">
            {benefits.map((key, i) => (
              <div key={key} className={cn("grid items-stretch gap-6 md:grid-cols-2", i % 2 === 1 && "md:[&>*:first-child]:order-2")}>
                {i === 3 ? (
                  <div className="relative min-h-[280px] overflow-hidden rounded-3xl">
                    <Image src="/images/tsue-building.webp" alt={t("home.heroCaption")} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_45%]" />
                  </div>
                ) : (
                  <div className={cn("relative min-h-[280px] overflow-hidden rounded-3xl", ["bg-soft-green", "bg-lavender", "bg-amber-soft", "", "bg-sky-soft", "bg-brand"][i])} aria-hidden>
                    <div className="absolute inset-0 ts-pattern" />
                    <span className={cn("absolute bottom-6 left-8 font-[family-name:var(--font-display)] text-[9rem] font-bold leading-none tracking-tighter", i === 5 ? "text-lime" : "text-ink/10")}>0{i + 1}</span>
                  </div>
                )}
                <div className="flex flex-col justify-center rounded-3xl border border-line p-8 md:p-12">
                  <p className="eyebrow text-brand">0{i + 1}</p>
                  <h3 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">{t(`benefits.${key}.title`)}</h3>
                  <p className="mt-4 text-lg leading-relaxed text-muted">{t(`benefits.${key}.text`)}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Lifecycle */}
      <section className="bg-brand-deep py-24 text-white on-dark md:py-32" aria-labelledby="lifecycle-title">
        <Container>
          <div className="mb-16 max-w-3xl">
            <h2 id="lifecycle-title" className="display-lg">
              {t("home.lifecycleTitle")}
            </h2>
            <p className="mt-5 text-lg text-white/70">{t("home.lifecycleText")}</p>
          </div>
          <Lifecycle />
        </Container>
      </section>

      {/* Partners */}
      <section className="py-24 md:py-28" aria-labelledby="partners-title">
        <Container>
          <h2 id="partners-title" className="display-md mb-12">
            {t("home.partnersTitle")}
          </h2>
          {partners.length ? (
            <ul className="grid grid-cols-2 border-l border-t border-line sm:grid-cols-3 lg:grid-cols-5">
              {partners.map((p) => (
                <li key={p.id} className="relative flex h-32 items-center justify-center border-b border-r border-line p-6">
                  {p.logo_url ? (
                    <Image src={p.logo_url} alt={p.name} width={160} height={64} className="max-h-14 w-auto object-contain grayscale transition hover:grayscale-0" unoptimized={p.logo_url.startsWith("/api/")} />
                  ) : (
                    <span className="text-center text-sm font-semibold text-muted">{p.name}</span>
                  )}
                  {p.is_demo ? (
                    <span className="absolute right-2 top-2">
                      <DemoBadge />
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.partnersEmpty")} />
          )}
        </Container>
      </section>

      {/* Events + News */}
      <section className="bg-off-white py-24 md:py-32">
        <Container className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5" aria-labelledby="events-title">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 id="events-title" className="display-md">
                {t("home.eventsTitle")}
              </h2>
            </div>
            {events.length ? events.map((e) => <EventCard key={e.id} event={e} locale={locale} />) : <EmptyState title={t("common.emptyTitle")} text={t("home.eventsEmpty")} />}
            <Link href={L("/events")} className={cn(buttonVariants({ variant: "outline" }), "mt-6")}>
              {t("common.viewAll")}
            </Link>
          </div>
          <div className="lg:col-span-7" aria-labelledby="news-title">
            <h2 id="news-title" className="display-md mb-8">
              {t("home.newsTitle")}
            </h2>
            {news.items.length ? (
              <div className="grid gap-8 sm:grid-cols-2">
                {news.items.slice(0, 2).map((n) => (
                  <NewsCard key={n.id} item={n} locale={locale} />
                ))}
              </div>
            ) : (
              <EmptyState title={t("common.emptyTitle")} text={t("home.newsEmpty")} />
            )}
            <Link href={L("/news")} className={cn(buttonVariants({ variant: "outline" }), "mt-8")}>
              {t("common.viewAll")}
            </Link>
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="bg-brand py-24 text-white on-dark md:py-36">
        <Container>
          <h2 className="display-xl max-w-5xl">{t("home.ctaTitle")}</h2>
          <p className="mt-8 max-w-xl text-xl text-white/75">{t("home.ctaText")}</p>
          <div className="mt-12 flex flex-wrap gap-3">
            <Link href={L("/apply")} className={buttonVariants({ variant: "lime", size: "lg" })}>
              {t("nav.apply")} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href={L("/contact")} className={buttonVariants({ variant: "outline-light", size: "lg" })}>
              {t("home.ctaContact")}
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
