import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { getT, tr } from "@/lib/i18n/messages";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getContentSection, getSiteSettings, type FooterContent } from "@/lib/services/content";
import { MotionToggle } from "@/components/motion/motion-toggle";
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
  const link = "draw text-sm";
  const head = "draw text-lg font-bold";
  const group = (items: [string, string, boolean?][]) => (
    <ul className="space-y-2.5">
      {items.map(([label, href, strong]) => (
        <li key={href}><Link href={L(href)} className={strong ? head : link}>{label}</Link></li>
      ))}
    </ul>
  );
  const external = (label: string, url: string) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-1.5`}>
      {label} <ArrowUpRight className="h-4 w-4" aria-hidden /><span className="sr-only">({t("common.newTab")})</span>
    </a>
  );
  return (
    <footer className="on-dark relative overflow-hidden bg-brand text-white">
      <div className="mx-auto max-w-7xl px-4 pt-14 md:px-6 md:pt-20">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1.7fr_1fr_1fr_1fr_2fr]">
          <div className="col-span-2 lg:col-span-1">
            <Wordmark tone="light" />
            <p className="mt-4 max-w-xs text-sm">{tr(custom?.text, locale) || t("meta.orgFull")}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {contact.address ? <li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0" aria-hidden /> {contact.address}</li> : null}
              {contact.email ? <li><a href={`mailto:${contact.email}`} className={`${link} inline-flex gap-2`}><Mail className="h-4 w-4 shrink-0" aria-hidden /> {contact.email}</a></li> : null}
              {contact.phone ? <li><a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={`${link} inline-flex gap-2`}><Phone className="h-4 w-4 shrink-0" aria-hidden /> {contact.phone}</a></li> : null}
            </ul>
            {socials.length ? (
              <>
                <h2 className="mt-7 text-lg font-bold">{t("footer.follow")}</h2>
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
              <h2 className="text-lg font-bold">{t("footer.sites")}</h2>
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
            <h2 className="mb-3 text-lg font-bold">{t("footer.newsletterTitle")}</h2>
            <NewsletterForm />
          </div>
        </div>
      </div>

      <div data-loop="" className="relative mx-auto mt-14 max-w-7xl px-4 md:mt-20 md:px-6">
        <p className="whitespace-nowrap font-display text-[18vw] font-black uppercase leading-[0.8] xl:text-[14.6rem]" aria-hidden>TSUE STATION</p>
        <Image src="/brand/logo-light.webp" alt="" width={192} height={192} className="float absolute bottom-[62%] right-[3%] w-[15vw] max-w-44" />
      </div>

      <div className="mx-auto mt-8 max-w-7xl px-4 pb-6 md:px-6">
        <div className="flex flex-col gap-4 border-t border-white/60 pt-5 text-xs uppercase lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href={L("/privacy")} className="draw">{t("nav.privacy")}</Link>
            <Link href={L("/terms")} className="draw">{t("nav.terms")}</Link>
            <MotionToggle className="draw inline-flex items-center gap-1.5 uppercase" />
            <LanguageSwitcher light />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p>© {new Date().getFullYear()} TSUE STATION – {t("common.copyright").replace(/\.$/, "")}</p>
            <a href="#top" className="group inline-flex items-center gap-2 font-bold">
              {t("footer.top")}
              <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-white text-brand"><ArrowUp className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-1" aria-hidden /></span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
