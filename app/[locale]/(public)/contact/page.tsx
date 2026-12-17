import { Container, PageHeader } from "@/components/ui/misc";
import { ContactForm } from "@/components/forms/public-forms";
import { getSiteSettings } from "@/lib/services/content";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/contact", t("pages.contactTitle"), t("pages.contactText"));
}

export default async function ContactPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const { contact } = await getSiteSettings();
  const has = contact.address || contact.email || contact.phone;
  return (
    <>
      <PageHeader eyebrow="TSUE STATION" title={t("pages.contactTitle")} text={t("pages.contactText")} />
      <Container className="grid gap-14 py-14 lg:grid-cols-[1fr_380px]">
        <ContactForm />
        <aside className="h-fit rounded-2xl bg-off-white p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("pages.contactInfo")}</h2>
          {has ? (
            <dl className="space-y-3 text-sm">
              {contact.address ? <div><dt className="text-muted">{t("common.location")}</dt><dd>{contact.address}</dd></div> : null}
              {contact.email ? <div><dt className="text-muted">{t("forms.email")}</dt><dd><a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a></dd></div> : null}
              {contact.phone ? <div><dt className="text-muted">{t("forms.phone")}</dt><dd><a className="underline" href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a></dd></div> : null}
              {contact.mapUrl ? <div><a className="text-brand underline" href={contact.mapUrl} target="_blank" rel="noopener noreferrer">Map ↗</a></div> : null}
            </dl>
          ) : (
            <p className="text-sm text-muted">{t("pages.contactNotSet")}</p>
          )}
        </aside>
      </Container>
    </>
  );
}
