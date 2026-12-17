import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/api", "/en/dashboard", "/ru/dashboard", "/en/admin", "/ru/admin", "/login", "/register"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
