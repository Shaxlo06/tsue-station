import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/layout/wordmark";
import { resolveLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/messages";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

export default async function AuthLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 md:px-12">
        <div className="flex items-center justify-between">
          <Link href={localePath(locale, "/")}><Wordmark /></Link>
          <LanguageSwitcher />
        </div>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</main>
      </div>
      <div className="relative hidden bg-brand-deep lg:block">
        <Image src="/images/tsue-building.webp" alt={t("home.heroCaption")} fill sizes="50vw" className="object-cover object-[50%_40%] opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-deep via-brand-deep/30 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="display-md">{t("meta.slogan")}</p>
          <p className="mt-3 text-white/70">{t("meta.orgFull")}</p>
        </div>
      </div>
    </div>
  );
}
