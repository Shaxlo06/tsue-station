import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { FooterForm, HeroForm, IntroForm, OpportunitiesForm } from "@/components/app/admin-misc-forms";
import { Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { getSection } from "@/lib/services/cms";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function AdminContent({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "content.manage");
  const [hero, opportunities, intro, footer] = await Promise.all([getSection("hero"), getSection("opportunities"), getSection("intro"), getSection("footer")]);
  const links: [string, string][] = [["ecosystem", "admin.menu.ecosystem"], ["mentors", "admin.menu.mentors"], ["messages", "admin.menu.messages"], ["subscribers", "admin.subscribers"], ["registrations", "admin.registrations"]];
  return (
    <>
      <PageTitle title={t("admin.menu.content")} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.contentHero")}</h2><HeroForm content={(hero?.content ?? {}) as never} status={hero?.status ?? "draft"} /></Card>
          <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.introTitle")}</h2><IntroForm content={(intro?.content ?? {}) as never} status={intro?.status ?? "draft"} /></Card>
        </div>
        <div className="space-y-6">
        <Card className="p-6"><h2 className="mb-1 text-lg font-semibold">{t("home.opportunitiesTitle")}</h2><p className="mb-4 text-sm text-muted">{t("admin.opportunitiesHint")}</p><OpportunitiesForm values={(opportunities?.content ?? {}) as Record<string, string>} /></Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("admin.otherContent")}</h2>
          <ul className="space-y-2">{links.map(([k, label]) => <li key={k}><Link href={localePath(locale, `/admin/r/${k}`)} className="block rounded-lg border border-line px-4 py-3 text-sm hover:bg-off-white">{t(label)} →</Link></li>)}</ul>
        </Card>
        </div>
        <Card className="p-6 lg:col-span-2"><h2 className="mb-4 text-lg font-semibold">{t("admin.footerTitle")}</h2><FooterForm content={(footer?.content ?? {}) as never} /></Card>
      </div>
    </>
  );
}
