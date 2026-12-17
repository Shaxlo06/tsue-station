import { Container, PageHeader } from "@/components/ui/misc";
import { getT } from "@/lib/i18n/messages";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";
import { PRIVACY } from "@/lib/legal";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  return pageMeta(locale, "/privacy", getT(locale)("pages.privacyTitle"));
}

export default async function Page({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const doc = PRIVACY[locale];
  return (
    <>
      <PageHeader title={t("pages.privacyTitle")} text={formatDate(doc.updated, locale)} />
      <Container className="max-w-3xl py-14">
        <div className="prose-ts">
          {doc.sections.map((s) => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((p) => <p key={p}>{p}</p>)}
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
