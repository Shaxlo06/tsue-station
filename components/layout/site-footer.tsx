import Link from "next/link";
import { getT } from "@/lib/i18n/messages";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getSiteSettings } from "@/lib/services/content";
import { Container } from "@/components/ui/misc";
import { Wordmark } from "./wordmark";
import { NewsletterForm } from "./newsletter-form";

const SOCIAL_LABELS: Record<string, string> = { telegram: "Telegram", instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", youtube: "YouTube" };

export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const { contact, social } = await getSiteSettings();
  const L = (p: string) => localePath(locale, p);
  const socials = Object.entries(social).filter(([, url]) => typeof url === "string" && /^https?:\/\//.test(url));
  const columns = [
    { title: t("footer.explore"), links: [[t("nav.startups"), "/startups"], [t("nav.programs"), "/programs"], [t("nav.research"), "/research"], [t("nav.competitions"), "/competitions"]] },
    { title: t("footer.community"), links: [[t("nav.mentors"), "/mentors"], [t("nav.investors"), "/investors"], [t("nav.partners"), "/partners"], [t("nav.events"), "/events"]] },
    { title: t("footer.center"), links: [[t("nav.aboutCenter"), "/about"], [t("nav.team"), "/team"], [t("nav.news"), "/news"], [t("nav.contact"), "/contact"]] },
  ];
  return (
    <footer className="bg-brand-deep text-white on-dark">
      <Container className="pt-20 pb-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-sm text-white/60">{t("meta.orgFull")}</p>
            <h2 className="mt-6 text-2xl font-semibold tracking-tight">{t("footer.newsletterTitle")}</h2>
            <p className="mt-2 max-w-md text-sm text-white/60">{t("footer.newsletterText")}</p>
            <div className="mt-6 max-w-md">
              <NewsletterForm />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {columns.map((col) => (
              <div key={col.title}>
                <h3 className="eyebrow mb-4 text-lime">{col.title}</h3>
                <ul className="space-y-2.5">
                  {col.links.map(([label, href]) => (
                    <li key={href}>
                      <Link href={L(href)} className="text-sm text-white/80 hover:text-white">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="col-span-2 sm:col-span-3">
              <h3 className="eyebrow mb-4 text-lime">{t("pages.contactInfo")}</h3>
              {contact.address || contact.email || contact.phone ? (
                <ul className="space-y-1.5 text-sm text-white/80">
                  {contact.address ? <li>{contact.address}</li> : null}
                  {contact.email ? (
                    <li>
                      <a href={`mailto:${contact.email}`} className="hover:text-white">
                        {contact.email}
                      </a>
                    </li>
                  ) : null}
                  {contact.phone ? (
                    <li>
                      <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-white">
                        {contact.phone}
                      </a>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <p className="text-sm text-white/50">{t("pages.contactNotSet")}</p>
              )}
              {socials.length ? (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label={t("footer.social")}>
                  {socials.map(([key, url]) => (
                    <li key={key}>
                      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-white/20 px-3 py-1 text-xs hover:border-lime hover:text-lime">
                        {SOCIAL_LABELS[key] ?? key}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
        <div className="mt-20 overflow-hidden">
          <Wordmark tone="light" size="xl" />
        </div>
        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} TSUE STATION · {t("meta.orgFull")}. {t("common.copyright")}
          </p>
          <div className="flex gap-5">
            <Link href={L("/privacy")} className="hover:text-white">
              {t("nav.privacy")}
            </Link>
            <Link href={L("/terms")} className="hover:text-white">
              {t("nav.terms")}
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
