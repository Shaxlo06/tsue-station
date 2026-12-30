import Image from "next/image";
import { Marquee } from "@/components/motion/marquee";
import { Badge, Container } from "@/components/ui/misc";
import { getT, tr } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";
import { listEcosystem } from "@/lib/services/content";
import type { EcosystemOrganization } from "@/lib/types";
import { safeExternalUrl } from "@/lib/utils";

/** Organizations of the national ecosystem, directly above the footer. Not partners unless the administrator confirmed it. */
export async function EcosystemSection({ locale }: { locale: Locale }) {
  const orgs = await listEcosystem();
  if (!orgs.length) return null;
  const t = getT(locale);
  const rows = orgs.length >= 8 ? [orgs.filter((_, i) => i % 2 === 0), orgs.filter((_, i) => i % 2 === 1)] : [orgs];

  const item = (o: EcosystemOrganization) => {
    const name = tr(o.name, locale);
    const url = safeExternalUrl(o.website);
    const mark = o.logo_url ? (
      <Image src={o.logo_url} alt={name} width={260} height={96} className="h-12 w-auto max-w-48 object-contain opacity-70 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0 group-focus-visible:opacity-100 group-focus-visible:grayscale-0" unoptimized={o.logo_url.startsWith("/api/")} />
    ) : o.short_name ? (
      <span className="whitespace-nowrap text-2xl font-bold tracking-tight md:text-[28px]">{o.short_name}</span>
    ) : (
      <span className="max-w-56 border-l-2 border-current pl-3 text-[15px] font-bold leading-snug">{name}</span>
    );
    const body = (
      <>
        <span className="flex h-12 items-center transition-transform duration-300 group-hover:-translate-y-1">{mark}</span>
        <span className="flex items-center gap-2 text-[13px] text-muted">
          {t.has(`ecosystem.categories.${o.category}`) ? t(`ecosystem.categories.${o.category}`) : null}
          {o.is_confirmed_partner ? <Badge tone="brand">{t("ecosystem.partner")}</Badge> : null}
        </span>
      </>
    );
    const cls = "group flex flex-col text-ink/75 transition-colors duration-300";
    return (
      <li key={o.id} className="shrink-0 px-7 md:px-10">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" title={tr(o.description, locale) || name} className={`${cls} hover:text-brand focus-visible:text-brand`}>
            {body}
            <span className="sr-only"> ({t("common.newTab")})</span>
          </a>
        ) : (
          <div className={cls}>{body}</div>
        )}
      </li>
    );
  };

  return (
    <section className="overflow-hidden bg-tint py-16 md:py-20" aria-labelledby="ecosystem-title">
      <Container>
        <h2 id="ecosystem-title" data-split="" className="display-lg">{t("home.orgsTitle")}</h2>
        <p data-reveal="" className="mt-3 max-w-xl text-[15px] text-muted md:text-base">{t("home.orgsText")}</p>
      </Container>
      <div className="mt-9 space-y-8 md:mt-11 md:space-y-10">
        {rows.map((row, i) => (
          <Marquee key={i} hold reverse={i === 1} seconds={row.length * 9} className="marquee-fade">
            <ul className="contents">{row.map(item)}</ul>
          </Marquee>
        ))}
      </div>
      {orgs.some((o) => !o.is_confirmed_partner) ? <Container className="mt-9"><p className="text-[13px] text-muted">{t("home.orgsNote")}</p></Container> : null}
    </section>
  );
}
