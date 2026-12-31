import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import "../globals.css";
import { alternateLanguages, htmlLang, isLocale, locales, localePath, type Locale } from "@/lib/i18n/config";
import { getMessages, getT } from "@/lib/i18n/messages";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { siteUrl } from "@/lib/env";

// Geist (SIL Open Font License, app/fonts): the only candidate with every Latin and Cyrillic letter of the site. The files
// are cut by scripts/make-fonts.py. adjustFontFallback is off: its Arial fallback would win over the families that follow.
const latin = localFont({ src: "../fonts/geist-latin.woff2", weight: "400 700", variable: "--font-geist", display: "swap", adjustFontFallback: false });
const cyrillic = localFont({ src: "../fonts/geist-cyrillic.woff2", weight: "400 700", variable: "--font-geist-cyrillic", display: "swap", preload: false, adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+0300-0304, U+0400-052F" }] });
// Used by the Chinese pages only (see :lang(zh-Hans) in globals.css), so no other language downloads it.
const chinese = localFont({ src: "../fonts/noto-sans-sc.woff2", weight: "400 700", variable: "--font-sc", display: "swap", preload: false, adjustFontFallback: false });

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
    alternates: { canonical: localePath(l, "/"), languages: alternateLanguages("/") },
    openGraph: { type: "website", siteName: "TSUE STATION", locale: htmlLang[l], title: `TSUE STATION — ${t("meta.slogan")}`, description: t("meta.description"), images: [{ url: "/images/tsue-building.webp", width: 1094, height: 730, alt: t("home.heroCaption") }] },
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
    <html lang={htmlLang[locale]} className={`${latin.variable} ${cyrillic.variable} ${chinese.variable}`}>
      <body className="min-h-screen bg-white">
        <I18nProvider locale={locale} messages={getMessages(locale)}>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </I18nProvider>
      </body>
    </html>
  );
}
