import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { HeroForm } from "@/components/app/admin-misc-forms";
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
  const hero = await getSection("hero");
  const links: [string, string][] = [["mentors", "admin.menu.mentors"], ["messages", "admin.menu.messages"], ["subscribers", "admin.subscribers"], ["registrations", "admin.registrations"]];
  return (
    <>
      <PageTitle title={t("admin.menu.content")} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.contentHero")}</h2><HeroForm content={(hero?.content ?? {}) as never} status={hero?.status ?? "draft"} /></Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("admin.otherContent")}</h2>
          <ul className="space-y-2">{links.map(([k, label]) => <li key={k}><Link href={localePath(locale, `/admin/r/${k}`)} className="block rounded-lg border border-line px-4 py-3 text-sm hover:bg-off-white">{t(label)} →</Link></li>)}</ul>
        </Card>
      </div>
    </>
  );
}
