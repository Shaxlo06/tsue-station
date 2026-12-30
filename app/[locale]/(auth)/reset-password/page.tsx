import { ResetForm } from "@/components/forms/auth-forms";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export default async function ResetPage({ params, searchParams }: PageProps) {
  const t = getT(await resolveLocale(params));
  const token = sp((await searchParams).token);
  return (
    <>
      <h1 className="mb-8 text-[26px] font-semibold tracking-tight">{t("auth.resetTitle")}</h1>
      <ResetForm token={token} />
    </>
  );
}
