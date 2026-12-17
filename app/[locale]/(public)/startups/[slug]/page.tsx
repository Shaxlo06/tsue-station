import { notFound } from "next/navigation";
import Link from "next/link";
import { ProjectCard } from "@/components/cards/cards";
import { CoverArt } from "@/components/cards/cover-art";
import { Badge, Container, DemoBadge } from "@/components/ui/misc";
import { getProjectBySlug, getRelatedProjects, lookupNames } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  return p ? pageMeta(locale, `/startups/${slug}`, p.name, p.tagline ?? undefined) : {};
}

export default async function StartupPage({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const t = getT(locale);
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const [related, programs] = await Promise.all([getRelatedProjects(project), lookupNames("programs", project.program_id ? [project.program_id] : [])]);
  const program = project.program_id ? programs[project.program_id] : null;
  const facts: [string, string | null][] = [
    [t("pages.industry"), project.industry_code ? t(`industries.${project.industry_code}`) : null],
    [t("pages.stage"), t(`stages.${project.stage}`)],
    [t("pages.founderCategory"), project.applicant_category ? t(`categories.${project.applicant_category}`) : null],
    [t("pages.program"), program ? tr(program.title, locale) : null],
    [t("pages.technology"), project.technology_direction],
    [t("common.year"), project.year ? String(project.year) : null],
  ];
  return (
    <article>
      <header className="border-b border-line bg-off-white pt-32 pb-14 md:pt-40">
        <Container className="grid gap-10 lg:grid-cols-[1fr_360px] lg:items-end">
          <div>
            <Link href={localePath(locale, "/startups")} className="text-sm text-muted hover:text-ink">← {t("pages.startupsTitle")}</Link>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {project.industry_code ? <Badge>{t(`industries.${project.industry_code}`)}</Badge> : null}
              <Badge tone="green">{t(`stages.${project.stage}`)}</Badge>
              {project.is_demo ? <DemoBadge /> : null}
            </div>
            <h1 className="display-lg mt-5">{project.name}</h1>
            {project.tagline ? <p className="mt-5 max-w-2xl text-xl text-muted">{project.tagline}</p> : null}
            {project.website ? <a href={project.website} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-brand underline underline-offset-4">{t("common.website")} ↗</a> : null}
          </div>
          <CoverArt src={project.logo_url ?? project.cover_url} alt={project.name} label={project.name} className="aspect-square rounded-3xl" sizes="360px" priority />
        </Container>
      </header>
      <Container className="grid gap-14 py-16 lg:grid-cols-[1fr_320px]">
        <div className="space-y-12">
          {project.is_demo ? <p className="rounded-lg bg-amber-soft px-4 py-3 text-sm text-[#7a4d00]">{t("common.demoNotice")}</p> : null}
          {project.description ? <section className="prose-ts text-lg">{project.description.split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</section> : null}
          {project.problem ? <section><h2 className="eyebrow mb-3 text-brand">{t("pages.problem")}</h2><p className="text-lg leading-relaxed">{project.problem}</p></section> : null}
          {project.solution ? <section><h2 className="eyebrow mb-3 text-brand">{t("pages.solution")}</h2><p className="text-lg leading-relaxed">{project.solution}</p></section> : null}
          {project.public_team?.length ? (
            <section>
              <h2 className="eyebrow mb-4 text-brand">{t("pages.team")}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {project.public_team.map((m, i) => (
                  <li key={i} className="rounded-xl border border-line p-4"><p className="font-medium">{m.name}</p>{m.role ? <p className="text-sm text-muted">{m.role}</p> : null}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {project.achievements?.length ? (
            <section>
              <h2 className="eyebrow mb-4 text-brand">{t("pages.achievements")}</h2>
              <ul className="space-y-2">{project.achievements.map((a, i) => <li key={i} className="flex gap-2"><span className="text-brand">★</span>{a}</li>)}</ul>
            </section>
          ) : null}
          {project.media_urls?.length ? (
            <section>
              <h2 className="eyebrow mb-4 text-brand">{t("pages.media")}</h2>
              <div className="grid gap-4 sm:grid-cols-2">{project.media_urls.map((u, i) => <CoverArt key={i} src={u} alt={`${project.name} ${i + 1}`} label={project.name} className="aspect-video rounded-xl" />)}</div>
            </section>
          ) : null}
        </div>
        <aside>
          <dl className="divide-y divide-line rounded-2xl border border-line">
            {facts.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-5 py-3 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
        </aside>
      </Container>
      {related.length ? (
        <section className="border-t border-line bg-off-white py-16">
          <Container>
            <h2 className="display-md mb-10">{t("pages.related")}</h2>
            <div className="grid gap-5 md:grid-cols-3">{related.map((p) => <ProjectCard key={p.id} project={p} locale={locale} />)}</div>
          </Container>
        </section>
      ) : null}
    </article>
  );
}
