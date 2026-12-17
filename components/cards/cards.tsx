import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock, MapPin, Users } from "lucide-react";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath, type Locale } from "@/lib/i18n/config";
import { formatDate, cn } from "@/lib/utils";
import type { EventItem, Mentor, NewsItem, Program, Project, Competition } from "@/lib/types";
import { CoverArt } from "./cover-art";
import { Badge, DemoBadge } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { STREAM_STYLES } from "@/lib/constants";

export function ProjectCard({ project, locale, className }: { project: Project; locale: Locale; className?: string }) {
  const t = getT(locale);
  const href = localePath(locale, `/startups/${project.slug}`);
  const cat = project.applicant_category;
  return (
    <article className={cn("group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-xl hover:shadow-ink/5", className)}>
      <CoverArt src={project.cover_url ?? project.logo_url} alt={project.name} label={project.name} className="aspect-[4/3]" />
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {project.industry_code ? <Badge>{t(`industries.${project.industry_code}`)}</Badge> : null}
          <Badge tone="green">{t(`stages.${project.stage}`)}</Badge>
          {project.is_demo ? <DemoBadge /> : null}
        </div>
        <h3 className="text-xl font-semibold tracking-tight">
          <Link href={href} className="after:absolute after:inset-0">
            {project.name}
          </Link>
        </h3>
        {project.tagline ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{project.tagline}</p> : null}
        {project.achievements?.length ? <p className="mt-3 text-xs font-medium text-brand">★ {project.achievements[0]}</p> : null}
        <div className="mt-auto flex items-center justify-between pt-5 text-xs text-muted">
          {cat ? (
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-full", STREAM_STYLES[cat].dot)} aria-hidden />
              {t(`categories.${cat}`)}
            </span>
          ) : (
            <span />
          )}
          <span className="inline-flex items-center gap-1 font-medium text-ink group-hover:text-brand">
            {t("common.details")} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}

export function ProgramStateBadge({ state, locale }: { state: Program["application_state"]; locale: Locale }) {
  const t = getT(locale);
  return <Badge tone={state === "open" ? "lime" : state === "upcoming" ? "amber" : "neutral"}>{t(`common.${state}_status`)}</Badge>;
}

export function ProgramCard({ program, locale, large }: { program: Program; locale: Locale; large?: boolean }) {
  const t = getT(locale);
  const title = tr(program.title, locale);
  const href = localePath(locale, `/programs/${program.slug}`);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-off-white">
      <CoverArt src={program.cover_url} alt={title} label={title} className={large ? "aspect-[16/10]" : "aspect-[4/3]"} />
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ProgramStateBadge state={program.application_state} locale={locale} />
          {program.is_demo ? <DemoBadge /> : null}
        </div>
        <h3 className={cn("font-semibold tracking-tight", large ? "text-2xl md:text-3xl" : "text-xl")}>{title}</h3>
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
        <div className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-none tracking-tight">{formatDate(event.starts_at, locale, { day: "2-digit" })}</div>
        <div className="mt-1 text-xs uppercase tracking-wider text-muted">{formatDate(event.starts_at, locale, { month: "short", year: "numeric" })}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone="lavender">{t(`eventTypes.${event.event_type}`)}</Badge>
          {event.is_demo ? <DemoBadge /> : null}
        </div>
        <h3 className="text-lg font-semibold tracking-tight">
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

export function NewsCard({ item, locale }: { item: NewsItem; locale: Locale }) {
  const t = getT(locale);
  const title = tr(item.title, locale);
  return (
    <article className="group relative flex h-full flex-col">
      <CoverArt src={item.cover_url} alt={title} label={title} className="aspect-[16/10] rounded-2xl" />
      <div className="mt-4 flex items-center gap-2 text-xs text-muted">
        <time dateTime={item.published_at ?? undefined}>{formatDate(item.published_at, locale)}</time>
        {item.category ? <span>· {item.category}</span> : null}
        {item.is_demo ? <DemoBadge label={t("common.demo")} /> : null}
      </div>
      <h3 className="mt-2 text-lg font-semibold leading-snug tracking-tight">
        <Link href={localePath(locale, `/news/${item.slug}`)} className="after:absolute after:inset-0 group-hover:text-brand">
          {title}
        </Link>
      </h3>
      {tr(item.excerpt, locale) ? <p className="mt-2 line-clamp-2 text-sm text-muted">{tr(item.excerpt, locale)}</p> : null}
      <span className="mt-3 text-sm font-medium text-brand">{t("common.details")} →</span>
    </article>
  );
}

export function MentorCard({ mentor, locale }: { mentor: Mentor; locale: Locale }) {
  const t = getT(locale);
  return (
    <article className="group relative">
      <CoverArt src={mentor.photo_url} alt={mentor.full_name} label={mentor.full_name} className="aspect-[4/5] rounded-2xl" sizes="(min-width: 1024px) 25vw, 50vw" />
      <div className="mt-4">
        <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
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
  return (
    <article className="grid gap-6 rounded-2xl border border-line p-6 md:grid-cols-[240px_1fr]">
      <CoverArt src={item.cover_url} alt={title} label={title} className="aspect-[4/3] rounded-xl" sizes="240px" />
      <div>
        <div className="mb-2 flex items-center gap-2">
          {item.is_demo ? <DemoBadge /> : null}
          {item.registration_deadline ? (
            <Badge tone="amber">
              {t("pages.registrationDeadline")}: {formatDate(item.registration_deadline, locale)}
            </Badge>
          ) : null}
        </div>
        <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
        {tr(item.summary, locale) ? <p className="mt-2 text-muted">{tr(item.summary, locale)}</p> : null}
        {tr(item.description, locale) ? <p className="mt-3 text-sm leading-relaxed">{tr(item.description, locale)}</p> : null}
        {tr(item.prize, locale) ? (
          <p className="mt-3 text-sm">
            <span className="font-medium">{t("pages.prize")}:</span> {tr(item.prize, locale)}
          </p>
        ) : null}
        <Link href={localePath(locale, "/apply")} className={cn(buttonVariants({ size: "sm" }), "mt-5")}>
          {t("common.apply")}
        </Link>
      </div>
    </article>
  );
}
