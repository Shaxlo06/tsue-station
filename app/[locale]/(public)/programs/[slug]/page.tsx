import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, Users } from "lucide-react";
import { ProgramStateBadge, ProjectCard } from "@/components/cards/cards";
import { CoverArt } from "@/components/cards/cover-art";
import { Container, DemoBadge } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getProgramBySlug, listProjects } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const p = await getProgramBySlug(slug);
  return p ? pageMeta(locale, `/programs/${slug}`, tr(p.title, locale), tr(p.summary, locale)) : {};
}

export default async function ProgramPage({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const t = getT(locale);
  const program = await getProgramBySlug(slug);
  if (!program) notFound();
  const projects = await listProjects({ program: program.id, pageSize: 6 });
  const title = tr(program.title, locale);
  const description = tr(program.description, locale);
  return (
    <article>
      <header className="bg-brand-deep pt-32 pb-16 text-white on-dark md:pt-40">
        <Container className="grid gap-10 lg:grid-cols-[1fr_420px] lg:items-end">
          <div>
            <Link href={localePath(locale, "/programs")} className="text-sm text-white/60 hover:text-white">← {t("pages.programsTitle")}</Link>
            <div className="mt-6 flex items-center gap-2"><ProgramStateBadge state={program.application_state} locale={locale} />{program.is_demo ? <DemoBadge /> : null}</div>
            <h1 className="display-lg mt-5">{title}</h1>
            {tr(program.summary, locale) ? <p className="mt-5 max-w-2xl text-xl text-white/75">{tr(program.summary, locale)}</p> : null}
            {program.application_state === "open" ? (
              <Link href={localePath(locale, `/apply?program=${program.id}`)} className={buttonVariants({ variant: "accent", size: "lg", className: "mt-8" })}>{t("pages.programApplyCta")}</Link>
            ) : null}
          </div>
          <CoverArt src={program.cover_url} alt={title} label={title} className="aspect-[4/3] rounded-[32px]" sizes="420px" priority />
        </Container>
      </header>
      <Container className="grid gap-14 py-16 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="eyebrow mb-4 text-brand">{t("pages.programAbout")}</h2>
          {program.is_demo ? <p className="mb-6 rounded-lg bg-amber-soft px-4 py-3 text-sm text-[#7a4d00]">{t("common.demoNotice")}</p> : null}
          <div className="prose-ts text-lg">{(description || tr(program.summary, locale)).split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>
        </div>
        <aside>
          <dl className="space-y-4 rounded-2xl border border-line p-6 text-sm">
            {program.deadline ? <div><dt className="flex items-center gap-2 text-muted"><CalendarDays className="h-4 w-4" aria-hidden />{t("common.deadline")}</dt><dd className="mt-1 text-base font-medium">{formatDate(program.deadline, locale)}</dd></div> : null}
            {tr(program.duration, locale) ? <div><dt className="flex items-center gap-2 text-muted"><Clock className="h-4 w-4" aria-hidden />{t("common.duration")}</dt><dd className="mt-1 text-base font-medium">{tr(program.duration, locale)}</dd></div> : null}
            {tr(program.audience, locale) ? <div><dt className="flex items-center gap-2 text-muted"><Users className="h-4 w-4" aria-hidden />{t("common.audience")}</dt><dd className="mt-1 text-base font-medium">{tr(program.audience, locale)}</dd></div> : null}
          </dl>
        </aside>
      </Container>
      {projects.items.length ? (
        <section className="border-t border-line bg-off-white py-16">
          <Container>
            <h2 className="display-md mb-10">{t("home.featuredTitle")}</h2>
            <div className="grid gap-5 md:grid-cols-3">{projects.items.map((p) => <ProjectCard key={p.id} project={p} locale={locale} />)}</div>
          </Container>
        </section>
      ) : null}
    </article>
  );
}
