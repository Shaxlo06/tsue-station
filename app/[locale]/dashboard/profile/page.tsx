import { PageTitle } from "@/components/app/app-shell";
import { ProfileForm, TelegramLinkCard } from "@/components/app/profile-form";
import { Badge, Card } from "@/components/ui/misc";
import { requirePageSession } from "@/lib/auth/session";
import { adminDb } from "@/lib/db";
import { isTelegramEnabled } from "@/lib/env";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function ProfilePage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale);
  const p = session.profile;
  const { data: link } = await adminDb().from("external_accounts").select("id,verified_at").eq("profile_id", session.id).eq("provider", "telegram").not("verified_at", "is", null).maybeSingle();
  return (
    <>
      <PageTitle title={t("dashboard.profile")} />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <ProfileForm email={session.email} profile={{ full_name: p.full_name ?? "", phone: p.phone ?? "", applicant_category: p.applicant_category ?? "", organization_name: p.organization_name ?? "", faculty: p.faculty ?? "", department: p.department ?? "", position: p.position ?? "", locale: p.locale ?? locale }} />
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-3 text-lg font-semibold">{t("admin.rolesLabel")}</h2>
            <div className="flex flex-wrap gap-2">{session.roles.map((r) => <Badge key={r} tone="green">{t(`roles.${r}`)}</Badge>)}</div>
            <p className="mt-3 text-xs text-muted">{t("dashboard.rolesNote")}</p>
          </Card>
          <Card className="p-6">
            <h2 className="mb-3 text-lg font-semibold">{t("dashboard.telegram")}</h2>
            <TelegramLinkCard enabled={isTelegramEnabled()} linked={Boolean(link)} />
          </Card>
        </div>
      </div>
    </>
  );
}
