import Link from "next/link";
import { Container, EmptyState, PageHeader } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  return pageMeta(locale, "/team", getT(locale)("pages.teamTitle"));
}

/** Team profiles are not invented: the page stays an empty state until verified profiles are added. */
export default async function TeamPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return (
    <>
      <PageHeader eyebrow={t("nav.about")} title={t("pages.teamTitle")} />
      <Container className="py-14">
        <EmptyState title={t("common.emptyTitle")} text={t("pages.teamText")} action={<Link href={localePath(locale, "/mentors")} className={buttonVariants({ variant: "outline" })}>{t("nav.mentors")}</Link>} />
      </Container>
    </>
  );
}
