import Image from "next/image";
import { Container, DemoBadge, EmptyState, PageHeader } from "@/components/ui/misc";
import { listPartners } from "@/lib/services/content";
import { getT, tr } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";
import { PARTNER_CATEGORIES } from "@/lib/constants";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/partners", t("pages.partnersTitle"), t("pages.partnersText"));
}

export default async function PartnersPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const partners = await listPartners();
  const groups = PARTNER_CATEGORIES.map((c) => ({ c, items: partners.filter((p) => p.category === c) })).filter((g) => g.items.length);
  return (
    <>
      <PageHeader eyebrow={t("nav.about")} title={t("pages.partnersTitle")} text={t("pages.partnersText")} />
      <Container className="space-y-14 py-14 md:py-20">
        {groups.length ? (
          groups.map(({ c, items }) => (
            <section key={c}>
              <h2 className="eyebrow mb-5 text-brand">{t(`partnerCategories.${c}`)}</h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p) => (
                  <li key={p.id} className="flex items-start gap-4 rounded-2xl border border-line p-5">
                    <div className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-off-white">
                      {p.logo_url ? <Image src={p.logo_url} alt={p.name} width={96} height={48} className="max-h-10 w-auto object-contain" unoptimized={p.logo_url.startsWith("/api/")} /> : <span className="text-xs font-semibold text-muted">{p.name.slice(0, 12)}</span>}
                    </div>
                    <div>
                      <h3 className="flex items-center gap-2 font-semibold">{p.name}{p.is_demo ? <DemoBadge /> : null}</h3>
                      {tr(p.description, locale) ? <p className="mt-1 text-sm text-muted">{tr(p.description, locale)}</p> : null}
                      {p.website ? <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-brand underline">{t("common.website")} ↗</a> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : (
          <EmptyState title={t("common.emptyTitle")} text={t("home.partnersEmpty")} />
        )}
      </Container>
    </>
  );
}
