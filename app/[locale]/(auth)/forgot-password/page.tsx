import { ForgotForm } from "@/components/forms/auth-forms";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function ForgotPage({ params }: PageProps) {
  const t = getT(await resolveLocale(params));
  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-tight">{t("auth.forgotTitle")}</h1>
      <p className="mt-2 mb-8 text-muted">{t("auth.forgotText")}</p>
      <ForgotForm />
    </>
  );
}
