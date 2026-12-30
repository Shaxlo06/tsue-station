import Link from "next/link";
import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getContentSection, getSiteSettings, type FooterContent } from "@/lib/services/content";
import { MotionToggle } from "@/components/motion/motion-toggle";
import { RocketGlyph } from "@/components/motion/orbits";
import { safeExternalUrl } from "@/lib/utils";
import { LanguageSwitcher } from "./language-switcher";
import { NewsletterForm } from "./newsletter-form";
import { SocialIcon } from "./social-icon";
import { Wordmark } from "./wordmark";

const SOCIAL_LABELS: Record<string, string> = { telegram: "Telegram", instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", youtube: "YouTube", x: "X" };

/** Structure of the stationf.co footer (identity, link groups, sites, newsletter, legal bar) in the TSUE colour. */
export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const [{ contact, social }, custom] = await Promise.all([getSiteSettings(), getContentSection<FooterContent>("footer")]);
  const L = (p: string) => localePath(locale, p);
  const socials = Object.entries(social).filter(([key, url]) => SOCIAL_LABELS[key] && safeExternalUrl(url));
  const link = "footer-link text-sm text-white/75 hover:text-white";
  const head = "footer-link text-[15px] font-bold";
  const group = (items: [string, string, boolean?][]) => (
    <ul className="space-y-2.5">
      {items.map(([label, href, strong]) => (
        <li key={href}><Link href={L(href)} className={strong ? head : link}>{label}</Link></li>
      ))}
    </ul>
  );
  const external = (label: string, url: string) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className={link}>
      {label} <ArrowUpRight className="h-4 w-4" aria-hidden /><span className="sr-only">({t("common.newTab")})</span>
    </a>
  );
  return (
    <footer data-loop="" className="on-dark relative overflow-hidden bg-brand-deep text-white">
      <svg viewBox="-350 -350 700 700" className="footer-orbits" fill="none" aria-hidden>
        <g transform="rotate(-24) scale(1 0.42)">
          {[150, 235, 320].map((r, i) => (
            <g key={r} className="spin" style={{ "--spin-time": `${60 + i * 35}s`, animationDirection: i === 1 ? "reverse" : undefined } as React.CSSProperties}>
              <circle r={r} stroke="#83c9f4" strokeOpacity={0.3 - i * 0.07} strokeWidth="1.25" strokeDasharray={i === 1 ? "3 10" : undefined} />
              <circle cx={r} r="5" fill="#2589ff" />
            </g>
          ))}
        </g>
        <g><animateMotion dur="38s" repeatCount="indefinite" rotate="auto" path="M-292 130A320 134 -24 0 1 292 -130A320 134 -24 0 1 -292 130" /><RocketGlyph /></g>
      </svg>
      <div className="mx-auto max-w-7xl px-4 relative pt-12 md:px-6 md:pt-16">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1.7fr_1fr_1fr_1fr_2fr]">
          <div className="col-span-2 lg:col-span-1">
            <Wordmark tone="light" />
            <p className="mt-4 max-w-[16rem] text-sm leading-relaxed text-white/75">{tr(custom?.text, locale) || t("meta.orgFull")}</p>
            <ul className="mt-4 space-y-2 text-sm text-white/75">
              {contact.address ? <li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0" aria-hidden /> {contact.address}</li> : null}
              {contact.email ? <li><a href={`mailto:${contact.email}`} className={link}><Mail className="h-4 w-4 shrink-0" aria-hidden /> {contact.email}</a></li> : null}
              {contact.phone ? <li><a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={link}><Phone className="h-4 w-4 shrink-0" aria-hidden /> {contact.phone}</a></li> : null}
            </ul>
            {socials.length ? (
              <>
                <h2 className="mt-6 text-[15px] font-bold">{t("footer.follow")}</h2>
                <ul className="mt-3 flex flex-wrap gap-4">
                  {socials.map(([key, url]) => (
                    <li key={key}>
                      <a href={url} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_LABELS[key]} className="block transition-[color,translate] duration-300 hover:-translate-y-1 hover:text-accent"><SocialIcon name={key} /></a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <nav aria-label={t("footer.explore")}>
            {group([[t("nav.startups"), "/startups", true], [t("nav.apply"), "/apply"], [t("nav.programs"), "/programs", true], [t("nav.academy"), "/academy"], [t("nav.research"), "/research"]])}
          </nav>
          <nav aria-label={t("footer.community")}>
            {group([[t("nav.events"), "/events", true], [t("nav.challenges"), "/competitions"], [t("nav.news"), "/news", true], [t("nav.mentors"), "/mentors"], [t("nav.investors"), "/investors"], [t("nav.partners"), "/partners"]])}
          </nav>
          <nav aria-label={t("footer.center")} className="col-span-2 grid grid-cols-2 gap-x-8 gap-y-8 lg:col-span-1 lg:block lg:space-y-8">
            {group([[t("nav.about"), "/about", true], [t("nav.team"), "/team"], [t("nav.contact"), "/contact"]])}
            <div>
              <h2 className="text-[15px] font-bold">{t("footer.sites")}</h2>
              <ul className="mt-2.5 space-y-2.5">
                <li>{external(t("footer.university"), "https://tsue.uz/")}</li>
                {(custom?.links ?? []).map((l) => {
                  const label = tr(l.label, locale);
                  const url = safeExternalUrl(l.url);
                  if (!label) return null;
                  return <li key={l.url + label}>{url ? external(label, url) : l.url.startsWith("/") ? <Link href={L(l.url)} className={link}>{label}</Link> : null}</li>;
                })}
              </ul>
            </div>
          </nav>
          <div className="col-span-2 lg:col-span-1">
            <h2 className="mb-3 text-[15px] font-bold">{t("footer.newsletterTitle")}</h2>
            <NewsletterForm />
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-12 max-w-7xl px-4 pb-6 md:mt-16 md:px-6">
        <div className="flex flex-col gap-4 border-t border-white/15 pt-5 text-[13px] text-white/70 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href={L("/privacy")} className="draw">{t("nav.privacy")}</Link>
            <Link href={L("/terms")} className="draw">{t("nav.terms")}</Link>
            <MotionToggle className="draw inline-flex items-center gap-1.5" />
            <LanguageSwitcher light />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p>© {new Date().getFullYear()} TSUE STATION – {t("common.copyright").replace(/\.$/, "")}</p>
            <a href="#top" className="group inline-flex items-center gap-2 font-bold text-white">
              {t("footer.top")}
              <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-white/10 transition-colors duration-300 group-hover:bg-white group-hover:text-brand"><ArrowUp className="lift h-4 w-4" aria-hidden /></span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
