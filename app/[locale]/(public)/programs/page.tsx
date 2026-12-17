import { ProgramCard } from "@/components/cards/cards";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { listPrograms } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/programs", t("pages.programsTitle"), t("pages.programsText"));
}

export default async function ProgramsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const programs = await listPrograms();
  const open = programs.filter((p) => p.application_state === "open");
  const rest = programs.filter((p) => p.application_state !== "open");
  return (
    <>
      <PageHeader eyebrow="TSUE STATION" title={t("pages.programsTitle")} text={t("pages.programsText")} />
      <Container className="py-14 md:py-20">
        {programs.length ? (
          <div className="space-y-16">
            {open.length ? (
              <section>
                <h2 className="eyebrow mb-6 text-brand">{t("common.open_status")}</h2>
                <div className="grid gap-5 md:grid-cols-2">{open.map((p) => <ProgramCard key={p.id} program={p} locale={locale} large />)}</div>
              </section>
            ) : null}
            {rest.length ? (
              <section>
                <h2 className="eyebrow mb-6 text-muted">{t("common.upcoming_status")} / {t("common.closed_status")}</h2>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{rest.map((p) => <ProgramCard key={p.id} program={p} locale={locale} />)}</div>
              </section>
            ) : null}
          </div>
        ) : (
          <EmptyState title={t("common.emptyTitle")} text={t("common.emptyText")} />
        )}
      </Container>
    </>
  );
}
