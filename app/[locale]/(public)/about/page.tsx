import Image from "next/image";
import Link from "next/link";
import { Container, PageHeader } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return pageMeta(locale, "/about", t("pages.aboutTitle"), t("pages.aboutLead"));
}

export default async function AboutPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const L = (p: string) => localePath(locale, p);
  return (
    <>
      <PageHeader eyebrow={t("meta.orgFull")} title={t("pages.aboutTitle")} text={t("pages.aboutLead")} />
      <Container className="grid gap-12 py-16 lg:grid-cols-2 lg:items-center">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[32px] lg:max-w-md">
          <Image src="/images/tsue-building.webp" alt={t("home.heroCaption")} fill sizes="(min-width:1024px) 450px, 100vw" className="object-cover object-[50%_40%]" />
        </div>
        <div>
          <h2 className="eyebrow mb-4 text-brand">{t("pages.aboutMission")}</h2>
          <p className="text-2xl leading-snug tracking-tight md:text-3xl">{t("pages.aboutMissionText")}</p>
          <p className="mt-6 text-muted">{t("meta.description")}</p>
        </div>
      </Container>
      <section className="border-y border-line bg-off-white py-16">
        <Container>
          <h2 className="display-md mb-10">{t("pages.aboutWhat")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {(["mentorship", "investment", "research", "integration", "community", "monitoring"] as const).map((k) => (
              <div key={k} className="rounded-2xl bg-white p-6">
                <h3 className="text-lg font-semibold">{t(`benefits.${k}.title`)}</h3>
                <p className="mt-2 text-sm text-muted">{t(`benefits.${k}.text`)}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
      <Container id="infrastructure" className="scroll-mt-28 py-16">
        <h2 className="display-md mb-4">{t("pages.aboutInfrastructure")}</h2>
        <p className="max-w-2xl text-lg text-muted">{t("pages.aboutInfrastructureText")}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={L("/team")} className={buttonVariants({ variant: "outline" })}>{t("nav.team")}</Link>
          <Link href={L("/mentors")} className={buttonVariants({ variant: "outline" })}>{t("nav.mentors")}</Link>
          <Link href={L("/partners")} className={buttonVariants({ variant: "outline" })}>{t("nav.partners")}</Link>
          <Link href={L("/contact")} className={buttonVariants({})}>{t("nav.contact")}</Link>
        </div>
      </Container>
    </>
  );
}
