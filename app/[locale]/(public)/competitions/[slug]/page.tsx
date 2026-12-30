import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverArt } from "@/components/cards/cover-art";
import { CompetitionApplyForm } from "@/components/forms/competition-form";
import { Badge, Container, DemoBadge } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";
import { getCompetitionBySlug } from "@/lib/services/content";
import { getOwnCompetitionApplication, questionsOf, registrationState } from "@/lib/services/competitions";
import { applyToCompetition } from "@/app/actions/competitions";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const found = await getCompetitionBySlug(slug);
  return found ? pageMeta(locale, `/competitions/${slug}`, tr(found.item.title, locale), tr(found.item.summary, locale)) : {};
}

export default async function CompetitionPage({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const found = await getCompetitionBySlug(slug);
  if (!found) notFound();
  const { item, criteria, jury } = found;
  const t = getT(locale);
  const session = await getSession();
  const own = session ? await getOwnCompetitionApplication(session.id, item.id) : null;
  const state = registrationState(item);
  const title = tr(item.title, locale);
  const results = item.results_published ? tr(item.results, locale) : "";
  const sections = [
    [t("pages.results"), results],
    [t("pages.competitionAbout"), tr(item.description, locale)],
    [t("pages.eligibility"), tr(item.eligibility, locale)],
    [t("pages.rules"), tr(item.rules, locale)],
    [t("pages.prize"), tr(item.prize, locale)],
  ].filter(([, text]) => text);
  const facts = [
    [t("pages.registrationStart"), formatDate(item.registration_starts_at, locale)],
    [t("pages.registrationDeadline"), formatDate(item.registration_deadline, locale)],
    [t("common.from"), formatDate(item.starts_at, locale)],
    [t("common.to"), formatDate(item.ends_at, locale)],
  ].filter(([, v]) => v);
  return (
    <article>
      <header className="pt-28 pb-10 md:pt-36">
        <Container>
          <Link href={localePath(locale, "/competitions")} className="text-muted hover:text-ink">← {t("nav.challenges")}</Link>
          <div className="mt-5 flex items-center gap-2"><Badge tone={state === "open" ? "brand" : "neutral"}>{t(`competition.${state}`)}</Badge>{item.is_demo ? <DemoBadge /> : null}</div>
          <h1 className="display-lg mt-4 max-w-4xl">{title}</h1>
          {tr(item.summary, locale) ? <p className="mt-4 max-w-3xl text-lg text-muted">{tr(item.summary, locale)}</p> : null}
        </Container>
      </header>
      <Container className="grid gap-12 pb-20 lg:grid-cols-[1fr_340px]">
        <div className="space-y-12">
          {item.cover_url ? <CoverArt src={item.cover_url} alt={title} label={title} className="aspect-[21/9] rounded-[32px]" sizes="(min-width: 1024px) 860px, 100vw" priority /> : null}
          {sections.map(([heading, text]) => (
            <section key={heading} className="prose-ts text-lg">
              <h2 className="!mt-0">{heading}</h2>
              {text.split(/\n\n+/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
            </section>
          ))}
          {criteria.length ? (
            <section>
              <h2 className="mb-4 text-2xl font-bold">{t("admin.criteria")}</h2>
              <ul className="divide-y divide-line border-y border-line">{criteria.map((c) => <li key={c.id} className="flex justify-between gap-4 py-3"><span>{tr(c.name, locale)}</span><span className="shrink-0 text-muted">{c.max_points} {t("common.points")}</span></li>)}</ul>
            </section>
          ) : null}
          {jury.length ? (
            <section>
              <h2 className="mb-4 text-2xl font-bold">{t("admin.jury")}</h2>
              <ul className="grid gap-4 sm:grid-cols-2">{jury.map((j) => <li key={j.id} className="border-t border-line pt-3"><p className="font-bold">{j.full_name}</p>{j.position ? <p className="text-muted">{j.position}</p> : null}</li>)}</ul>
            </section>
          ) : null}
          {state === "open" && session && !own ? (
            <section id="apply" className="scroll-mt-28 rounded-[32px] border border-line p-6 md:p-8">
              <h2 className="mb-6 text-2xl font-bold">{t("pages.competitionApply")}</h2>
              <CompetitionApplyForm action={applyToCompetition.bind(null, item.id, locale)} categories={item.categories ?? []} questions={questionsOf(item, locale)} defaults={{ name: session.profile.full_name ?? "", phone: session.profile.phone ?? "" }} />
            </section>
          ) : null}
        </div>
        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          {facts.length ? <dl className="divide-y divide-line rounded-[24px] border border-line">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-5 py-3"><dt className="text-muted">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl> : null}
          {own ? (
            <div className="rounded-[24px] bg-tint p-5"><p className="font-bold">{t("pages.yourApplication")}</p><p className="mt-1">{own.reference_no} · {t(`competitionStatus.${own.status}`)}</p></div>
          ) : state === "open" ? (
            session ? <a href="#apply" className={buttonVariants({ size: "lg", className: "w-full" })}>{t("common.apply")}</a> : <Link href={`${localePath(locale, "/login")}?next=${encodeURIComponent(`/competitions/${slug}`)}`} className={buttonVariants({ size: "lg", className: "w-full" })}>{t("pages.loginToApply")}</Link>
          ) : null}
        </aside>
      </Container>
    </article>
  );
}
