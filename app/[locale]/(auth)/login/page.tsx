import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/auth-forms";
import { getSession } from "@/lib/auth/session";
import { getAppMode } from "@/lib/env";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { pageMeta, resolveLocale, sp, type PageProps } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps) {
  const locale = await resolveLocale(params);
  return { ...pageMeta(locale, "/login", getT(locale)("auth.loginTitle")), robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const next = sp((await searchParams).next);
  if (await getSession()) redirect(localePath(locale, "/dashboard"));
  const mode = getAppMode();
  let demo: { email: string; role: string }[] = [];
  if (mode === "demo") {
    const { DEMO_ACCOUNTS } = await import("@/lib/db/demo-seed");
    demo = DEMO_ACCOUNTS;
  }
  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-tight">{t("auth.loginTitle")}</h1>
      <p className="mt-2 mb-8 text-muted">{t("auth.loginText")}</p>
      {mode === "unconfigured" ? <p className="mb-6 rounded-lg bg-amber-soft p-3 text-sm">{t("auth.notConfigured")}</p> : null}
      <LoginForm next={next} />
      <p className="mt-6 text-sm text-muted">{t("auth.noAccount")} <Link href={localePath(locale, "/register")} className="font-medium text-brand hover:underline">{t("auth.registerTitle")}</Link></p>
      {demo.length ? (
        <details className="mt-8 rounded-xl border border-dashed border-line p-4 text-sm">
          <summary className="cursor-pointer font-medium">{t("auth.demoAccounts")}</summary>
          <p className="mt-2 text-xs text-muted">Parol / Password: <code>Demo12345</code></p>
          <ul className="mt-2 space-y-1 text-xs">{demo.map((d) => <li key={d.email}><code>{d.email}</code> — {t(`roles.${d.role}`)}</li>)}</ul>
        </details>
      ) : null}
    </>
  );
}
