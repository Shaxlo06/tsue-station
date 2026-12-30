import Link from "next/link";
import { ProjectCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { Input, Select } from "@/components/ui/form";
import { DirectoryFilters } from "@/components/landing/directory-filters";
import { buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { categoryName, getCategories, listProjects, listProjectYears, listPrograms } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, sp, type PageProps } from "@/lib/i18n/server";
import { APPLICANT_CATEGORIES, INDUSTRIES, PROJECT_STAGES } from "@/lib/constants";
import { SlidersHorizontal } from "lucide-react";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/startups", t("pages.startupsTitle"), t("pages.startupsText"));
}

export default async function StartupsPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const q = await searchParams;
  const filters = { q: sp(q.q), category: sp(q.category), industry: sp(q.industry), stage: sp(q.stage), program: sp(q.program), tech: sp(q.tech), year: sp(q.year), sort: (["newest", "oldest", "alpha"] as const).find((x) => x === sp(q.sort)) ?? ("featured" as const) };
  const page = Math.max(1, Number(sp(q.page)) || 1);
  const [result, programs, years, categories] = await Promise.all([listProjects({ ...filters, page }), listPrograms(), listProjectYears(), getCategories()]);
  const industries = categories.length ? categories.map((c) => ({ code: c.code, label: categoryName(categories, c.code, locale) ?? c.code })) : INDUSTRIES.map((c) => ({ code: c as string, label: t(`industries.${c}`) }));
  const base = localePath(locale, "/startups");
  const current = Object.fromEntries(Object.entries(filters).filter(([k, v]) => v && !(k === "sort" && v === "featured"))) as Record<string, string>;
  const advancedActive = Boolean(filters.category || filters.stage || filters.program || filters.tech || filters.year);
  const active = Object.entries(filters).filter(([k, v]) => v && k !== "sort").length;

  const filterFields = (
    <>
      <div>
        <label htmlFor="f-category" className="mb-1 block text-xs font-medium text-muted">{t("pages.applicantCategory")}</label>
        <Select id="f-category" name="category" defaultValue={filters.category ?? ""}>
          <option value="">{t("common.all")}</option>
          {APPLICANT_CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}
        </Select>
      </div>
      <div>
        <label htmlFor="f-stage" className="mb-1 block text-xs font-medium text-muted">{t("pages.stage")}</label>
        <Select id="f-stage" name="stage" defaultValue={filters.stage ?? ""}>
          <option value="">{t("common.all")}</option>
          {PROJECT_STAGES.filter((s) => s !== "archived").map((c) => <option key={c} value={c}>{t(`stages.${c}`)}</option>)}
        </Select>
      </div>
      <div>
        <label htmlFor="f-program" className="mb-1 block text-xs font-medium text-muted">{t("pages.program")}</label>
        <Select id="f-program" name="program" defaultValue={filters.program ?? ""}>
          <option value="">{t("common.all")}</option>
          {programs.map((p) => <option key={p.id} value={p.id}>{tr(p.title, locale)}</option>)}
        </Select>
      </div>
      <div>
        <label htmlFor="f-tech" className="mb-1 block text-xs font-medium text-muted">{t("pages.technology")}</label>
        <Input id="f-tech" name="tech" defaultValue={filters.tech ?? ""} />
      </div>
      <div>
        <label htmlFor="f-year" className="mb-1 block text-xs font-medium text-muted">{t("common.year")}</label>
        <Select id="f-year" name="year" defaultValue={filters.year ?? ""}>
          <option value="">{t("common.all")}</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
      </div>
    </>
  );

  return (
    <>
      <PageHeader title={t("pages.startupsTitle")} text={t("pages.startupsText")} />
      <Container className="pt-4 pb-16 md:pb-24">
        <DirectoryFilters
          base={base}
          query={current}
          chips={industries.map((c) => ({ value: c.code, label: c.label }))}
          advanced={
            <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
              <details className="group min-w-0 flex-1" open={advancedActive || undefined}>
                <summary className="inline-flex cursor-pointer list-none items-center gap-2 py-2 text-sm font-bold uppercase">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden /> <span className="draw">{t("common.moreFilters")}</span>
                </summary>
                <div className="grid gap-3 pt-3 sm:grid-cols-2 lg:grid-cols-5">{filterFields}</div>
              </details>
              <div>
                <label htmlFor="f-sort" className="sr-only">{t("common.sort")}</label>
                <Select id="f-sort" name="sort" defaultValue={filters.sort} className="w-48">
                  <option value="featured">{t("pages.sortFeatured")}</option>
                  <option value="newest">{t("common.newest")}</option>
                  <option value="oldest">{t("common.oldest")}</option>
                  <option value="alpha">{t("common.alphabetical")}</option>
                </Select>
              </div>
            </div>
          }
        >
          <div className="mt-6 mb-6 flex items-center gap-5 text-sm text-muted">
            <p aria-live="polite">{t("common.total")}: {result.total}</p>
            {active ? <Link href={base} scroll={false} className="draw font-bold text-brand">{t("common.reset")}</Link> : null}
          </div>
          {result.items.length ? (
            <div key={JSON.stringify([current, page])} className="card-in grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {result.items.map((p, i) => <div key={p.id} style={{ "--i": i } as React.CSSProperties}><ProjectCard project={p} locale={locale} /></div>)}
            </div>
          ) : (
            <EmptyState title={active ? t("common.noResults") : t("home.firstTitle")} text={active ? undefined : t("home.firstText")} action={active ? undefined : <Link href={localePath(locale, "/apply")} className={buttonVariants({})}>{t("nav.apply")}</Link>} />
          )}
        </DirectoryFilters>
        <Pagination page={result.page} total={result.total} pageSize={result.pageSize} basePath={base} query={filters} locale={locale} />
      </Container>
    </>
  );
}
