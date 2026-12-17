import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Inter, Inter_Tight } from "next/font/google";
import { Toaster } from "sonner";
import "../globals.css";
import { isLocale, locales, localePath, type Locale } from "@/lib/i18n/config";
import { getMessages, getT } from "@/lib/i18n/messages";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { siteUrl } from "@/lib/env";

const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-inter", display: "swap" });
const display = Inter_Tight({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-display-face", display: "swap", weight: ["500", "600", "700"] });

// Every page depends on the session (header, dashboards) and on scheduled content visibility,
// so pages render per request; data reads are de-duplicated per request with React cache().
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l: Locale = isLocale(locale) ? locale : "uz";
  const t = getT(l);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `TSUE STATION — ${t("meta.slogan")}`, template: "%s · TSUE STATION" },
    description: t("meta.description"),
    applicationName: "TSUE STATION",
    alternates: { canonical: localePath(l, "/"), languages: { uz: "/", en: "/en", ru: "/ru" } },
    openGraph: { type: "website", siteName: "TSUE STATION", locale: l, title: `TSUE STATION — ${t("meta.slogan")}`, description: t("meta.description"), images: [{ url: "/images/tsue-building.webp", width: 1094, height: 730, alt: t("home.heroCaption") }] },
    twitter: { card: "summary_large_image" },
    icons: { icon: "/icon.svg" },
  };
}

export const viewport: Viewport = { themeColor: "#103d2e", width: "device-width", initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale === "uz" ? "uz-Latn" : locale} className={`${inter.variable} ${display.variable}`}>
      <body className="min-h-screen bg-white">
        <I18nProvider locale={locale} messages={getMessages(locale)}>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </I18nProvider>
      </body>
    </html>
  );
}
