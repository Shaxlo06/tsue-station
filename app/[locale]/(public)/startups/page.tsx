import Link from "next/link";
import { ProjectCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { Input, Select } from "@/components/ui/form";
import { Button, buttonVariants } from "@/components/ui/button";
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
        <label htmlFor="f-industry" className="mb-1 block text-xs font-medium text-muted">{t("pages.industry")}</label>
        <Select id="f-industry" name="industry" defaultValue={filters.industry ?? ""}>
          <option value="">{t("common.all")}</option>
          {industries.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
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
        <form method="get" action={base} className="mb-10" role="search">
          <div className="flex flex-col gap-3 md:flex-row">
            <label htmlFor="f-q" className="sr-only">{t("common.search")}</label>
            <Input id="f-q" name="q" type="search" defaultValue={filters.q ?? ""} placeholder={t("common.searchPlaceholder")} className="h-12 md:flex-1" />
            <label htmlFor="f-sort" className="sr-only">{t("common.sort")}</label>
            <Select id="f-sort" name="sort" defaultValue={filters.sort} className="h-12 md:w-48">
              <option value="featured">{t("pages.sortFeatured")}</option>
              <option value="newest">{t("common.newest")}</option>
              <option value="oldest">{t("common.oldest")}</option>
              <option value="alpha">{t("common.alphabetical")}</option>
            </Select>
            <Button type="submit" size="lg">{t("common.search")}</Button>
          </div>
          <details className="mt-4 rounded-xl border border-line md:hidden">
            <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4" aria-hidden /> {t("common.filters")} {active ? `(${active})` : ""}
            </summary>
            <div className="grid gap-3 border-t border-line p-4">{filterFields}</div>
          </details>
          <div className="mt-4 hidden grid-cols-6 gap-3 md:grid">{filterFields}</div>
          {active ? (
            <Link href={base} className={buttonVariants({ variant: "link", size: "sm" })}>{t("common.reset")}</Link>
          ) : null}
        </form>
        <p className="mb-6 text-sm text-muted" aria-live="polite">{t("common.total")}: {result.total}</p>
        {result.items.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((p) => <ProjectCard key={p.id} project={p} locale={locale} />)}
          </div>
        ) : (
          <EmptyState title={active ? t("common.noResults") : t("common.emptyTitle")} text={t("home.featuredEmpty")} />
        )}
        <Pagination page={result.page} total={result.total} pageSize={result.pageSize} basePath={base} query={filters} locale={locale} />
      </Container>
    </>
  );
}
