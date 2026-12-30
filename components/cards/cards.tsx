import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath, type Locale } from "@/lib/i18n/config";
import { formatDate, cn, safeExternalUrl } from "@/lib/utils";
import type { EventItem, Mentor, NewsItem, Program, Project, Competition } from "@/lib/types";
import { CoverArt } from "./cover-art";
import { StartupCardView, type StartupCardData } from "./startup-card";
import { categoryName, getCategories } from "@/lib/services/content";
import { registrationState } from "@/lib/services/competitions";
import { Badge, DemoBadge } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";

/** What a startup card shows, in the current language. Used by the catalogue and by the showcase on the homepage. */
export async function startupCardData(project: Project, locale: Locale): Promise<StartupCardData> {
  const t = getT(locale);
  const category = categoryName(await getCategories(), project.industry_code, locale) ?? (project.industry_code && t.has(`industries.${project.industry_code}`) ? t(`industries.${project.industry_code}`) : null);
  return {
    name: project.name,
    href: localePath(locale, `/startups/${project.slug}`),
    logo: project.logo_url,
    meta: [category, project.supporting_org].filter(Boolean).join(" · ") || null,
    text: tr(project.short_description, locale) || project.tagline,
    footer: project.achievements?.[0] || null,
    stage: t(`stages.${project.stage}`),
    website: safeExternalUrl(project.website),
    websiteLabel: t("links.visit"),
    badge: project.is_demo ? "DEMO" : null,
  };
}

/** Public startup card with data resolved for the current language. */
export async function ProjectCard({ project, locale, className }: { project: Project; locale: Locale; className?: string }) {
  return <StartupCardView className={className} data={await startupCardData(project, locale)} />;
}

export function ProgramStateBadge({ state, locale }: { state: Program["application_state"]; locale: Locale }) {
  const t = getT(locale);
  return <Badge tone={state === "open" ? "accent" : state === "upcoming" ? "amber" : "neutral"}>{t(`common.${state}_status`)}</Badge>;
}

export function ProgramCard({ program, locale, large }: { program: Program; locale: Locale; large?: boolean }) {
  const t = getT(locale);
  const title = tr(program.title, locale);
  const href = localePath(locale, `/programs/${program.slug}`);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40">
      <CoverArt src={program.cover_url} alt={title} label={title} className={large ? "aspect-[16/10]" : "aspect-[4/3]"} />
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ProgramStateBadge state={program.application_state} locale={locale} />
          {program.is_demo ? <DemoBadge /> : null}
        </div>
        <h3 className={cn("font-bold", large ? "text-xl" : "text-lg")}>{title}</h3>
        {tr(program.summary, locale) ? <p className="mt-2 text-sm leading-relaxed text-muted">{tr(program.summary, locale)}</p> : null}
        <dl className="mt-4 grid gap-1.5 text-sm">
          {program.deadline ? (
            <div className="flex gap-2">
              <dt className="text-muted">
                <CalendarDays className="inline h-4 w-4" aria-hidden /> {t("common.deadline")}:
              </dt>
              <dd className="font-medium">{formatDate(program.deadline, locale)}</dd>
            </div>
          ) : null}
          {tr(program.duration, locale) ? (
            <div className="flex gap-2">
              <dt className="text-muted">
                <Clock className="inline h-4 w-4" aria-hidden /> {t("common.duration")}:
              </dt>
              <dd className="font-medium">{tr(program.duration, locale)}</dd>
            </div>
          ) : null}
          {tr(program.audience, locale) ? (
            <div className="flex gap-2">
              <dt className="text-muted">
                <Users className="inline h-4 w-4" aria-hidden /> {t("common.audience")}:
              </dt>
              <dd className="font-medium">{tr(program.audience, locale)}</dd>
            </div>
          ) : null}
        </dl>
        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t("common.details")}
          </Link>
          {program.application_state === "open" ? (
            <Link href={localePath(locale, `/apply?program=${program.id}`)} className={buttonVariants({ variant: "primary", size: "sm" })}>
              {t("common.apply")}
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function EventCard({ event, locale }: { event: EventItem; locale: Locale }) {
  const t = getT(locale);
  const title = tr(event.title, locale);
  const d = new Date(event.starts_at);
  return (
    <article className="group relative flex gap-5 border-t border-line py-6">
      <div className="w-20 shrink-0 text-center">
        <div className="font-display text-3xl font-bold leading-none tracking-tight text-brand">{formatDate(event.starts_at, locale, { day: "2-digit" })}</div>
        <div className="mt-1 text-xs uppercase tracking-wider text-muted">{formatDate(event.starts_at, locale, { month: "short", year: "numeric" })}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone="lavender">{t(`eventTypes.${event.event_type}`)}</Badge>
          {event.is_demo ? <DemoBadge /> : null}
        </div>
        <h3 className="text-lg font-bold">
          <Link href={localePath(locale, `/events/${event.slug}`)} className="after:absolute after:inset-0 group-hover:text-brand">
            {title}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
          <span>{d.toLocaleTimeString(locale === "uz" ? "uz-UZ" : locale, { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" })}</span>
          {event.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              {event.location}
            </span>
          ) : null}
        </p>
      </div>
      <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-muted group-hover:text-brand" aria-hidden />
    </article>
  );
}

/** News tile of stationf.co: picture with the date and the headline on a dark bar. */
export function NewsCard({ item, locale }: { item: NewsItem; locale: Locale }) {
  const t = getT(locale);
  const title = tr(item.title, locale);
  return (
    <article className="group relative aspect-square overflow-hidden rounded-2xl border border-line bg-white">
      <CoverArt src={item.cover_url} alt="" label={title} className="absolute inset-0 transition-transform duration-700 ease-[var(--ease)] group-hover:scale-105" />
      <div className="absolute inset-x-0 bottom-0 bg-brand-deep/85 p-4 text-white transition-colors duration-300 group-hover:bg-brand">
        <div className="flex items-center gap-2 text-sm">
          <time dateTime={item.published_at ?? undefined}>{formatDate(item.published_at, locale)}</time>
          {item.is_demo ? <DemoBadge label={t("common.demo")} /> : null}
        </div>
        <h3 className="mt-1 line-clamp-3 text-lg font-bold leading-snug">
          <Link href={localePath(locale, `/news/${item.slug}`)} className="after:absolute after:inset-0">{title}</Link>
        </h3>
      </div>
    </article>
  );
}

export function MentorCard({ mentor, locale }: { mentor: Mentor; locale: Locale }) {
  const t = getT(locale);
  return (
    <article className="group relative">
      <CoverArt src={mentor.photo_url} alt={mentor.full_name} label={mentor.full_name} className="aspect-[4/5] rounded-2xl" sizes="(min-width: 1024px) 25vw, 50vw" />
      <div className="mt-4">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Link href={localePath(locale, `/mentors/${mentor.slug}`)} className="after:absolute after:inset-0 group-hover:text-brand">
            {mentor.full_name}
          </Link>
          {mentor.is_demo ? <DemoBadge /> : null}
        </h3>
        <p className="text-sm text-muted">{[mentor.position, mentor.organization].filter(Boolean).join(" · ")}</p>
        {mentor.expertise?.length ? (
          <p className="mt-2 flex flex-wrap gap-1">
            {mentor.expertise.slice(0, 3).map((e) => (
              <Badge key={e}>{t.has(`industries.${e}`) ? t(`industries.${e}`) : e}</Badge>
            ))}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function CompetitionCard({ item, locale }: { item: Competition; locale: Locale }) {
  const t = getT(locale);
  const title = tr(item.title, locale);
  const state = registrationState(item);
  return (
    <article className="group relative grid gap-6 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-brand/40 md:grid-cols-[260px_1fr]">
      <CoverArt src={item.cover_url} alt={title} label={title} className="aspect-[4/3] rounded-3xl" sizes="260px" />
      <div className="flex flex-col py-1">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={state === "open" ? "brand" : "neutral"}>{t(`competition.${state}`)}</Badge>
          {item.is_demo ? <DemoBadge /> : null}
        </div>
        <h3 className="text-2xl font-bold">
          <Link href={localePath(locale, `/competitions/${item.slug}`)} className="after:absolute after:inset-0 after:rounded-2xl">
            {title}
          </Link>
        </h3>
        {tr(item.summary, locale) ? <p className="mt-2 text-muted">{tr(item.summary, locale)}</p> : null}
        <p className="mt-auto flex items-center justify-between gap-4 pt-5 text-sm text-muted">
          <span>{item.registration_deadline ? `${t("pages.registrationDeadline")}: ${formatDate(item.registration_deadline, locale)}` : ""}</span>
          <span className="more-link text-brand">{t("common.details")}</span>
        </p>
      </div>
    </article>
  );
}
