import { CoverArt } from "@/components/cards/cover-art";
import { Badge, Container, DemoBadge, EmptyState, PageHeader } from "@/components/ui/misc";
import { listInvestors } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/investors", t("pages.investorsTitle"), t("pages.investorsText"));
}

export default async function InvestorsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const investors = await listInvestors();
  return (
    <>
      <PageHeader eyebrow={t("nav.about")} title={t("pages.investorsTitle")} text={t("pages.investorsText")} />
      <Container className="py-14 md:py-20">
        {investors.length ? (
          <div className="grid gap-5 md:grid-cols-2">
            {investors.map((inv) => (
              <article key={inv.id} className="grid grid-cols-[96px_1fr] gap-5 rounded-2xl border border-line p-6">
                <CoverArt src={inv.logo_url} alt={inv.name} label={inv.name} className="aspect-square rounded-xl" sizes="96px" />
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-semibold">{inv.name}{inv.is_demo ? <DemoBadge /> : null}</h2>
                  {tr(inv.description, locale) ? <p className="mt-1 text-sm text-muted">{tr(inv.description, locale)}</p> : null}
                  {inv.industries?.length ? <p className="mt-3 flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted">{t("pages.investorsInterests")}:</span>{inv.industries.map((i) => <Badge key={i}>{t.has(`industries.${i}`) ? t(`industries.${i}`) : i}</Badge>)}</p> : null}
                  {inv.stages?.length ? <p className="mt-2 flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted">{t("pages.investorsStages")}:</span>{inv.stages.map((s) => <Badge key={s} tone="green">{t.has(`stages.${s}`) ? t(`stages.${s}`) : s}</Badge>)}</p> : null}
                  {inv.website ? <a href={inv.website} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-brand underline">{t("common.website")} ↗</a> : null}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title={t("common.emptyTitle")} text={t("common.emptyText")} />
        )}
      </Container>
    </>
  );
}
