import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { listCompetitions, listEvents, listMentors, listNews, listPrograms, listProjects } from "@/lib/services/content";
import { locales, localePath } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const staticPaths = ["/", "/startups", "/programs", "/research", "/academy", "/mentors", "/investors", "/partners", "/events", "/competitions", "/news", "/about", "/team", "/contact", "/apply", "/privacy", "/terms"];
  const [projects, programs, mentors, events, news, competitions] = await Promise.all([listProjects({ pageSize: 1000 }), listPrograms(), listMentors(), listEvents("all"), listNews(1, 1000), listCompetitions()]);
  const dynamicPaths = [
    ...projects.items.map((p) => `/startups/${p.slug}`),
    ...programs.map((p) => `/programs/${p.slug}`),
    ...mentors.map((m) => `/mentors/${m.slug}`),
    ...competitions.map((c) => `/competitions/${c.slug}`),
    ...events.map((e) => `/events/${e.slug}`),
    ...news.items.map((n) => `/news/${n.slug}`),
  ];
  return [...staticPaths, ...dynamicPaths].map((path) => ({
    url: `${base}${localePath("uz", path)}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}${localePath(l, path)}`])) },
  }));
}
