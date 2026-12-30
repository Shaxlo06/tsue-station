import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Barlow_Condensed, Cabin, Fira_Sans, Sofia_Sans_Condensed } from "next/font/google";
import { Toaster } from "sonner";
import "../globals.css";
import { isLocale, locales, localePath, type Locale } from "@/lib/i18n/config";
import { getMessages, getT } from "@/lib/i18n/messages";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { siteUrl } from "@/lib/env";

// Same families as stationf.co (both SIL Open Font License). Neither has Cyrillic, so Russian text falls through
// to the closest Cyrillic matches. adjustFontFallback is off: its Arial metric fallback contains Cyrillic
// and would win over them.
const cabin = Cabin({ subsets: ["latin", "latin-ext"], variable: "--font-cabin", display: "swap", adjustFontFallback: false });
const barlow = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["700", "900"], variable: "--font-barlow", display: "swap", adjustFontFallback: false });
const cabinCyrillic = Fira_Sans({ subsets: ["cyrillic"], weight: ["400", "500", "600", "700"], variable: "--font-cabin-cyr", display: "swap", preload: false, adjustFontFallback: false });
const barlowCyrillic = Sofia_Sans_Condensed({ subsets: ["cyrillic"], weight: ["700", "900"], variable: "--font-barlow-cyr", display: "swap", preload: false, adjustFontFallback: false });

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
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
        { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      ],
      apple: "/apple-touch-icon.png",
    },
    manifest: "/manifest.webmanifest",
  };
}

export const viewport: Viewport = { themeColor: "#003b81", width: "device-width", initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale === "uz" ? "uz-Latn" : locale} className={`${cabin.variable} ${barlow.variable} ${cabinCyrillic.variable} ${barlowCyrillic.variable}`}>
      <body className="min-h-screen bg-white">
        <I18nProvider locale={locale} messages={getMessages(locale)}>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </I18nProvider>
      </body>
    </html>
  );
}
