import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Suspense } from "react";
import { MotionController } from "@/components/motion/motion-controller";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getAppMode } from "@/lib/env";
import { getT } from "@/lib/i18n/messages";

export default async function PublicLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "uz";
  const session = await getSession();
  const mode = getAppMode();
  const t = getT(locale);
  return (
    <>
      <SiteHeader user={session ? { name: session.profile.full_name ?? session.email, isStaff: can(session.roles, "admin.access") } : null} />
      <Suspense><MotionController /></Suspense>
      <main id="main" className="overflow-x-clip pt-14 lg:pt-[68px]">{children}</main>
      {mode !== "supabase" ? (
        <div className="bg-amber-soft px-5 py-2 text-center text-xs text-[#7a4d00]">{mode === "demo" ? `DEMO · ${t("common.demoNotice")}` : t("common.notConfigured")}</div>
      ) : null}
      <SiteFooter locale={locale} />
    </>
  );
}
