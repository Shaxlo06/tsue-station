import Link from "next/link";
import { RegisterForm } from "@/components/forms/auth-forms";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  return { ...pageMeta(locale, "/register", getT(locale)("auth.registerTitle")), robots: { index: false } };
}

export default async function RegisterPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-tight">{t("auth.registerTitle")}</h1>
      <p className="mt-2 mb-8 text-muted">{t("auth.registerText")}</p>
      <RegisterForm />
      <p className="mt-6 text-sm text-muted">{t("auth.haveAccount")} <Link href={localePath(locale, "/login")} className="font-medium text-brand hover:underline">{t("auth.loginTitle")}</Link></p>
    </>
  );
}
