import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProjectCard } from "@/components/cards/cards";
import { CoverArt } from "@/components/cards/cover-art";
import { Badge, Container, DemoBadge } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { STARTUP_LINKS } from "@/lib/constants";
import { formatDate, safeExternalUrl } from "@/lib/utils";
import { categoryName, getCategories, getMentorName, getProjectBySlug, getRelatedProjects, lookupNames } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  return p ? pageMeta(locale, `/startups/${slug}`, p.name, tr(p.short_description, locale) || p.tagline || undefined) : {};
}

export default async function StartupPage({ params }: PageProps<{ slug: string }>) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const t = getT(locale);
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const [related, programs, categories, mentor] = await Promise.all([getRelatedProjects(project), lookupNames("programs", project.program_id ? [project.program_id] : []), getCategories(), getMentorName(project.mentor_id)]);
  const category = categoryName(categories, project.industry_code, locale) ?? project.industry_code;
  const short = tr(project.short_description, locale) || project.tagline;
  const full = tr(project.full_description, locale) || project.description;
  const links = STARTUP_LINKS.map((k) => [k, safeExternalUrl(project[k])] as const).filter((x): x is readonly [(typeof STARTUP_LINKS)[number], string] => Boolean(x[1]));
  const program = project.program_id ? programs[project.program_id] : null;
  const facts: [string, string | null][] = [
    [t("pages.industry"), category],
    [t("pages.stage"), t(`stages.${project.stage}`)],
    [t("pages.founderCategory"), project.applicant_category ? t(`categories.${project.applicant_category}`) : null],
    [t("pages.program"), program ? tr(program.title, locale) : null],
    [t("pages.technology"), project.technology_direction],
    [t("admin.startup.founder"), project.founder ?? null],
    [t("forms.faculty"), project.faculty ?? null],
    [t("admin.startup.mentor"), mentor?.name ?? null],
    [t("admin.startup.launchDate"), project.launch_date ? formatDate(project.launch_date, locale) : null],
    [t("common.year"), !project.launch_date && project.year ? String(project.year) : null],
  ];
  return (
    <article>
      <header className="border-b border-line pt-10 pb-12 md:pt-14">
        <Container className="grid gap-10 lg:grid-cols-[1fr_260px] lg:items-center">
          <div>
            <Link href={localePath(locale, "/startups")} className="text-sm text-muted hover:text-ink">← {t("pages.startupsTitle")}</Link>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {project.industry_code ? <Badge>{category}</Badge> : null}
              <Badge tone="brand">{t(`stages.${project.stage}`)}</Badge>
              {project.is_demo ? <DemoBadge /> : null}
            </div>
            <h1 className="display-lg mt-5">{project.name}</h1>
            {short ? <p className="mt-5 max-w-2xl text-xl text-muted">{short}</p> : null}
            {links.length ? (
              <ul className="mt-7 flex flex-wrap gap-2">
                {links.map(([key, url], i) => (
                  <li key={key}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: i === 0 ? "primary" : "outline" })}>
                      {key === "website" ? t("links.visit") : t(`links.${key}`)} <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {project.logo_url ? (
            <div className="flex h-56 items-center justify-center rounded-[32px] border border-line bg-white p-8">
              <Image src={project.logo_url} alt={`${project.name} logo`} width={400} height={400} className="max-h-40 w-auto object-contain" priority unoptimized={project.logo_url.startsWith("/api/")} />
            </div>
          ) : null}
        </Container>
      </header>
      <Container className="grid gap-14 py-16 lg:grid-cols-[1fr_320px]">
        <div className="space-y-12">
          {project.cover_url ? <CoverArt src={project.cover_url} alt={project.name} label={project.name} className="aspect-video rounded-[32px]" sizes="(min-width: 1024px) 860px, 100vw" /> : null}
          {project.is_demo ? <p className="rounded-lg bg-amber-soft px-4 py-3 text-sm text-[#7a4d00]">{t("common.demoNotice")}</p> : null}
          {full ? <section className="prose-ts text-lg">{full.split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</section> : null}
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
              <ul className="space-y-2">{project.achievements.map((a, i) => <li key={i} className="flex gap-2"><span className="text-brand">•</span>{a}</li>)}</ul>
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
        <section className="border-t border-line py-16">
          <Container>
            <h2 className="display-md mb-10">{t("pages.related")}</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{related.map((p) => <ProjectCard key={p.id} project={p} locale={locale} />)}</div>
          </Container>
        </section>
      ) : null}
    </article>
  );
}
