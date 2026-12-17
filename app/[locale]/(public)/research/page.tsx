import Link from "next/link";
import { ProjectCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { listProjects } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";
import { RESEARCHER_SUBTYPES } from "@/lib/constants";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/research", t("pages.researchTitle"), t("pages.researchText"));
}

export default async function ResearchPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const projects = await listProjects({ category: "researcher", pageSize: 9 });
  return (
    <>
      <PageHeader eyebrow={t("streams.researcher.title")} title={t("pages.researchTitle")} text={t("pages.researchText")}>
        <Link href={localePath(locale, "/apply")} className={buttonVariants({ size: "lg", className: "mt-8" })}>{t("nav.apply")}</Link>
      </PageHeader>
      <Container className="grid gap-16 py-16 lg:grid-cols-2">
        <section>
          <h2 className="display-md mb-8">{t("pages.researchSteps")}</h2>
          <ol className="space-y-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n} className="flex gap-5 rounded-2xl bg-amber-soft p-6">
                <span className="font-[family-name:var(--font-display)] text-3xl font-semibold text-[#a86b00]">0{n}</span>
                <span className="text-lg">{t(`pages.researchStep${n}`)}</span>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="display-md mb-8">{t("pages.researchWho")}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {RESEARCHER_SUBTYPES.map((s) => <li key={s} className="py-4 text-lg">{t(`researcherSubtypes.${s}`)}</li>)}
          </ul>
          <ul className="mt-8 space-y-2 text-muted">
            {t.list("streams.researcher.items").map((i) => <li key={i}>— {i}</li>)}
          </ul>
        </section>
      </Container>
      <section className="border-t border-line bg-off-white py-16">
        <Container>
          <h2 className="display-md mb-10">{t("pages.researchProjects")}</h2>
          {projects.items.length ? (
            <div className="grid gap-5 md:grid-cols-3">{projects.items.map((p) => <ProjectCard key={p.id} project={p} locale={locale} />)}</div>
          ) : (
            <EmptyState title={t("common.emptyTitle")} text={t("home.featuredEmpty")} />
          )}
        </Container>
      </section>
    </>
  );
}
