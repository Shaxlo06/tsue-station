import { PageTitle } from "@/components/app/app-shell";
import { SettingsForm } from "@/components/app/admin-misc-forms";
import { Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { getSettings } from "@/lib/services/cms";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function AdminSettings({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "settings.manage");
  const s = await getSettings(session);
  return (
    <>
      <PageTitle title={t("admin.menu.settings")} text={t("admin.settingsNote")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.settingsContact")}</h2>
          <SettingsForm group="contact" values={s.contact ?? {}} fields={[{ name: "address", label: t("common.location"), type: "textarea" }, { name: "email", label: t("forms.email"), type: "email" }, { name: "phone", label: t("forms.phone"), type: "tel" }, { name: "hours", label: t("admin.workingHours") }, { name: "mapUrl", label: t("admin.mapUrl"), type: "url" }]} />
        </Card>
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.settingsSocial")}</h2>
          <SettingsForm group="social" values={s.social ?? {}} fields={["telegram", "instagram", "facebook", "linkedin", "youtube", "x"].map((n) => ({ name: n, label: n[0].toUpperCase() + n.slice(1), type: "url" }))} />
        </Card>
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.settingsSeo")}</h2>
          <SettingsForm group="seo" values={s.seo ?? {}} fields={[{ name: "description_uz", label: "Meta description (uz)", type: "textarea" }, { name: "description_en", label: "Meta description (en)", type: "textarea" }, { name: "description_ru", label: "Meta description (ru)", type: "textarea" }]} />
        </Card>
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.settingsUploads")}</h2>
          <SettingsForm group="uploads" values={s.uploads ?? {}} fields={[{ name: "maxMb", label: t("admin.maxUploadMb"), type: "number" }]} />
          <p className="mt-2 text-xs text-muted">{t("admin.uploadsNote")}</p>
        </Card>
      </div>
    </>
  );
}
