import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { locales, localePath } from "@/lib/i18n/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api", ...["/dashboard", "/admin", "/login", "/register"].flatMap((path) => locales.map((l) => localePath(l, path)))] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
