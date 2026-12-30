import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { CoverArt } from "@/components/cards/cover-art";
import { Badge, Container, DemoBadge } from "@/components/ui/misc";
import { EventRegistrationForm } from "@/components/forms/public-forms";
import { getEventBySlug } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDateTime, isFuture } from "@/lib/utils";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const e = await getEventBySlug(slug);
  return e ? pageMeta(locale, `/events/${slug}`, tr(e.title, locale), tr(e.summary, locale)) : {};
}

export default async function EventPage({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const t = getT(locale);
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const title = tr(event.title, locale);
  const canRegister = event.registration_open && isFuture(event.starts_at);
  return (
    <article>
      <Container className="pt-32 md:pt-40">
        <Link href={localePath(locale, "/events")} className="text-sm text-muted hover:text-ink">← {t("pages.eventsTitle")}</Link>
        <div className="mt-6 flex items-center gap-2"><Badge tone="lavender">{t(`eventTypes.${event.event_type}`)}</Badge>{event.is_demo ? <DemoBadge /> : null}</div>
        <h1 className="display-lg mt-5 max-w-4xl">{title}</h1>
        <p className="mt-6 flex flex-wrap gap-6 text-lg text-muted">
          <span className="inline-flex items-center gap-2"><CalendarDays className="h-5 w-5" aria-hidden />{formatDateTime(event.starts_at, locale)}</span>
          {event.location ? <span className="inline-flex items-center gap-2"><MapPin className="h-5 w-5" aria-hidden />{event.location}</span> : null}
        </p>
      </Container>
      <Container className="grid gap-12 py-14 lg:grid-cols-[1fr_380px]">
        <div>
          <CoverArt src={event.cover_url} alt={title} label={title} className="aspect-[16/9] rounded-[32px]" sizes="(min-width:1024px) 800px, 100vw" />
          {event.is_demo ? <p className="mt-8 rounded-lg bg-amber-soft px-4 py-3 text-sm text-[#7a4d00]">{t("common.demoNotice")}</p> : null}
          <div className="prose-ts mt-8 text-lg">{(tr(event.description, locale) || tr(event.summary, locale)).split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>
        </div>
        <aside className="h-fit rounded-2xl border border-line p-6 lg:sticky lg:top-28">
          <h2 className="mb-4 text-xl font-semibold">{t("pages.eventRegister")}</h2>
          {canRegister ? <EventRegistrationForm eventId={event.id} /> : <p className="text-muted">{t("pages.eventRegistrationClosed")}</p>}
        </aside>
      </Container>
    </article>
  );
}
