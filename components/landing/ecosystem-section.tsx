import Image from "next/image";
import { Marquee } from "@/components/motion/marquee";
import { Badge, Container } from "@/components/ui/misc";
import { getT, tr } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";
import { listEcosystem } from "@/lib/services/content";
import { ECOSYSTEM_LOGOS } from "@/lib/ecosystem";
import { ecosystemDescription } from "@/lib/ecosystem-i18n";
import type { EcosystemOrganization } from "@/lib/types";
import { safeExternalUrl } from "@/lib/utils";

/** Organizations of the national ecosystem, directly above the footer. Not partners unless the administrator confirmed it. */
export async function EcosystemSection({ locale }: { locale: Locale }) {
  const orgs = await listEcosystem();
  if (!orgs.length) return null;
  const t = getT(locale);
  const rows = orgs.length >= 8 ? [orgs.filter((_, i) => i % 2 === 0), orgs.filter((_, i) => i % 2 === 1)] : [orgs];

  const item = (o: EcosystemOrganization, copy = false) => {
    const name = tr(o.name, locale);
    const url = safeExternalUrl(o.website);
    const own = o.logo_url ? undefined : ECOSYSTEM_LOGOS[o.slug];
    // Equal weight for every logo: wide ones get lower, compact ones higher
    const shape = own ? own.width / own.height : 0;
    const high = shape > 7 ? 27 : shape > 4.5 ? 36 : shape > 3.6 ? 44 : shape > 2.95 ? 39 : shape > 2 ? 56 : 64;
    const mark = own ? (
      <>
        <Image src={own.src} alt={own.named ? "" : name} width={Math.round(high * shape)} height={high} style={{ height: high, width: "auto" }} className={own.dark ? "box-content rounded-lg bg-[#06142b] px-4 py-3" : undefined} unoptimized={own.src.endsWith(".svg")} loading="eager" fetchPriority="low" />
        {own.named ? <span className="max-w-44 text-[15px] font-bold leading-snug text-ink">{name}</span> : null}
      </>
    ) : o.logo_url ? (
      <Image src={o.logo_url} alt={name} width={320} height={120} className="h-14 w-auto max-w-56 object-contain" unoptimized={o.logo_url.startsWith("/api/")} />
    ) : (
      <span className="max-w-56 text-lg font-bold leading-snug text-ink">{o.short_name || name}</span>
    );
    const body = (
      <>
        {mark}
        {o.is_confirmed_partner ? <Badge tone="brand">{t("ecosystem.partner")}</Badge> : null}
      </>
    );
    const cls = "org-logo flex h-24 items-center gap-3.5";
    return (
      <li key={o.id} className="shrink-0 px-6 md:px-9">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" tabIndex={copy ? -1 : undefined} title={ecosystemDescription(o.slug, o.description, locale) || name} className={cls}>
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
    <section data-orgs="" className="overflow-hidden bg-white py-9 md:py-12 lg:py-14" aria-labelledby="ecosystem-title">
      <Container className="above">
        <h2 id="ecosystem-title" data-split="" className="display-lg">{t("home.orgsTitle")}</h2>
        <p data-reveal="" className="mt-3 max-w-xl text-[15px] text-muted md:text-base">{t("home.orgsText")}</p>
      </Container>
      <div className="above mt-4 space-y-1 md:mt-5 md:space-y-2">
        {rows.map((row, i) => (
          <div key={i} data-reveal={i ? "from-left" : "from-right"}><Marquee hold reverse={i === 1} seconds={row.length * (i ? 8.5 : 6.5)} className="marquee-fade" copy={<ul className="contents">{row.map((o) => item(o, true))}</ul>}>
            <ul className="contents">{row.map((o) => item(o))}</ul>
          </Marquee></div>
        ))}
      </div>
      {orgs.some((o) => !o.is_confirmed_partner) ? <Container className="above mt-4"><p className="text-[13px] text-muted">{t("home.orgsNote")}</p></Container> : null}
    </section>
  );
}
