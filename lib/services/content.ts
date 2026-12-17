import "server-only";
import { cache } from "react";
import { publicDb } from "@/lib/db";
import type { Competition, EventItem, Investor, Mentor, NewsItem, Partner, Program, Project } from "@/lib/types";

/**
 * Public read layer. Uses the anon client, so Row Level Security guarantees that only published
 * records are returned in production; the explicit filters below make the intent visible and keep
 * the demo store consistent.
 */

const VISIBLE = ["published", "scheduled"];
function visible<T extends { status: string; publish_at?: string | null }>(rows: T[]): T[] {
  const now = Date.now();
  return rows.filter((r) => r.status === "published" || (r.status === "scheduled" && r.publish_at && new Date(r.publish_at).getTime() <= now));
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error("[content]", e instanceof Error ? e.message : e);
    return fallback;
  }
}

// Columns readable by anon (see column grants in the security migration)
const MENTOR_PUBLIC = "id,slug,full_name,photo_url,position,organization,expertise,experience,languages,availability,bio,status,publish_at,is_demo,created_at,updated_at";
const INVESTOR_PUBLIC = "id,slug,name,investor_type,logo_url,description,industries,stages,website,status,publish_at,is_demo,created_at,updated_at";
const PROJECT_PUBLIC =
  "id,slug,name,tagline,description,problem,solution,industry_code,applicant_category,stage,program_id,technology_direction,logo_url,cover_url,achievements,public_team,media_urls,website,year,is_published,is_featured,published_at,is_demo,created_at,updated_at";

export const getStats = cache(async () =>
  safe(
    async () => {
      const db = publicDb();
      const [projects, programs, mentors, partners] = await Promise.all([
        db.from("projects").select("id", { count: "exact", head: true }).eq("is_published", true),
        db.from("programs").select("id,status,publish_at").in("status", VISIBLE),
        db.from("mentors").select("id,status,publish_at").in("status", VISIBLE),
        db.from("partners").select("id,status,publish_at").in("status", VISIBLE),
      ]);
      // Experts are counted through their public mentor profile only (expert records are private).
      return {
        startups: projects.count ?? 0,
        programs: visible((programs.data ?? []) as unknown as Program[]).length,
        mentors: visible((mentors.data ?? []) as unknown as Mentor[]).length,
        partners: visible((partners.data ?? []) as unknown as Partner[]).length,
      };
    },
    { startups: 0, programs: 0, mentors: 0, partners: 0 },
  ),
);

export type ProjectFilters = {
  q?: string;
  category?: string;
  industry?: string;
  stage?: string;
  program?: string;
  tech?: string;
  year?: string;
  sort?: "newest" | "oldest" | "alpha";
  page?: number;
  pageSize?: number;
};

export async function listProjects(filters: ProjectFilters = {}) {
  return safe(
    async () => {
      const pageSize = filters.pageSize ?? 12;
      const page = Math.max(1, filters.page ?? 1);
      let query = publicDb().from("projects").select(PROJECT_PUBLIC, { count: "exact" }).eq("is_published", true);
      if (filters.category) query = query.eq("applicant_category", filters.category);
      if (filters.industry) query = query.eq("industry_code", filters.industry);
      if (filters.stage) query = query.eq("stage", filters.stage);
      if (filters.program) query = query.eq("program_id", filters.program);
      if (filters.year && /^\d{4}$/.test(filters.year)) query = query.eq("year", Number(filters.year));
      if (filters.tech) query = query.ilike("technology_direction", `%${sanitizeLike(filters.tech)}%`);
      if (filters.q) {
        const q = sanitizeLike(filters.q);
        query = query.or(`name.ilike.%${q}%,tagline.ilike.%${q}%,description.ilike.%${q}%`);
      }
      if (filters.sort === "alpha") query = query.order("name", { ascending: true });
      else query = query.order("published_at", { ascending: filters.sort === "oldest" });
      const { data, count, error } = await query.range((page - 1) * pageSize, page * pageSize - 1);
      if (error) throw new Error(error.message);
      return { items: (data ?? []) as unknown as Project[], total: count ?? 0, page, pageSize };
    },
    { items: [] as Project[], total: 0, page: 1, pageSize: 12 },
  );
}

/** PostgREST filter strings must not contain control characters of the filter grammar. */
export function sanitizeLike(value: string) {
  return value.replace(/[%_,().*\\]/g, " ").trim().slice(0, 80);
}

export async function listFeaturedProjects(limit = 10) {
  return safe(async () => {
    const { data } = await publicDb().from("projects").select(PROJECT_PUBLIC).eq("is_published", true).eq("is_featured", true).order("published_at", { ascending: false }).limit(limit);
    return (data ?? []) as unknown as Project[];
  }, [] as Project[]);
}

export async function getProjectBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("projects").select(PROJECT_PUBLIC).eq("slug", slug).eq("is_published", true).maybeSingle();
    return (data ?? null) as unknown as Project | null;
  }, null);
}

export async function getRelatedProjects(project: Project, limit = 3) {
  return safe(async () => {
    const { data } = await publicDb().from("projects").select(PROJECT_PUBLIC).eq("is_published", true).neq("id", project.id).eq("industry_code", project.industry_code ?? "").limit(limit);
    let items = (data ?? []) as unknown as Project[];
    if (items.length < limit) {
      const { data: more } = await publicDb().from("projects").select(PROJECT_PUBLIC).eq("is_published", true).neq("id", project.id).order("published_at", { ascending: false }).limit(limit + 3);
      for (const p of (more ?? []) as unknown as Project[]) if (items.length < limit && !items.some((i) => i.id === p.id)) items = [...items, p];
    }
    return items;
  }, [] as Project[]);
}

export async function listProjectYears() {
  return safe(async () => {
    const { data } = await publicDb().from("projects").select("year").eq("is_published", true);
    return [...new Set(((data ?? []) as { year: number | null }[]).map((r) => r.year).filter((y): y is number => Boolean(y)))].sort((a, b) => b - a);
  }, [] as number[]);
}

export async function listPrograms(limit?: number) {
  return safe(async () => {
    const { data } = await publicDb().from("programs").select("*").in("status", VISIBLE).order("sort_order", { ascending: true });
    const items = visible((data ?? []) as Program[]);
    return limit ? items.slice(0, limit) : items;
  }, [] as Program[]);
}

export async function getProgramBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("programs").select("*").eq("slug", slug).maybeSingle();
    const items = visible(data ? [data as Program] : []);
    return items[0] ?? null;
  }, null);
}

export async function listMentors() {
  return safe(async () => {
    const { data } = await publicDb().from("mentors").select(MENTOR_PUBLIC).in("status", VISIBLE).order("full_name", { ascending: true });
    return visible((data ?? []) as unknown as Mentor[]);
  }, [] as Mentor[]);
}

export async function getMentorBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("mentors").select(MENTOR_PUBLIC).eq("slug", slug).maybeSingle();
    return visible(data ? [data as unknown as Mentor] : [])[0] ?? null;
  }, null);
}

export async function listInvestors() {
  return safe(async () => {
    const { data } = await publicDb().from("investors").select(INVESTOR_PUBLIC).in("status", VISIBLE).order("name", { ascending: true });
    return visible((data ?? []) as unknown as Investor[]);
  }, [] as Investor[]);
}

export async function listPartners() {
  return safe(async () => {
    const { data } = await publicDb().from("partners").select("*").in("status", VISIBLE).order("sort_order", { ascending: true });
    return visible((data ?? []) as Partner[]);
  }, [] as Partner[]);
}

export async function listEvents(kind: "upcoming" | "past" | "all" = "all", limit?: number) {
  return safe(async () => {
    const { data } = await publicDb().from("events").select("*").in("status", VISIBLE).order("starts_at", { ascending: kind !== "past" });
    const now = Date.now();
    let items = visible((data ?? []) as EventItem[]);
    if (kind === "upcoming") items = items.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() >= now);
    if (kind === "past") items = items.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() < now);
    return limit ? items.slice(0, limit) : items;
  }, [] as EventItem[]);
}

export async function getEventBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("events").select("*").eq("slug", slug).maybeSingle();
    return visible(data ? [data as EventItem] : [])[0] ?? null;
  }, null);
}

export async function listCompetitions() {
  return safe(async () => {
    const { data } = await publicDb().from("competitions").select("*").in("status", VISIBLE).order("starts_at", { ascending: false });
    return visible((data ?? []) as Competition[]);
  }, [] as Competition[]);
}

export async function listNews(page = 1, pageSize = 9) {
  return safe(
    async () => {
      const { data } = await publicDb().from("news").select("*").in("status", VISIBLE).order("published_at", { ascending: false });
      const all = visible((data ?? []) as NewsItem[]);
      return { items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageSize };
    },
    { items: [] as NewsItem[], total: 0, page, pageSize },
  );
}

export async function getNewsBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("news").select("*").eq("slug", slug).maybeSingle();
    return visible(data ? [data as NewsItem] : [])[0] ?? null;
  }, null);
}

export type ContactSettings = { address?: string; email?: string; phone?: string; mapUrl?: string };
export type SocialSettings = Partial<Record<"telegram" | "instagram" | "linkedin" | "facebook" | "youtube", string>>;
export type SeoSettings = { title?: string; description?: string };

export const getSiteSettings = cache(async () =>
  safe(
    async () => {
      const { data } = await publicDb().from("site_settings").select("key,value").in("key", ["contact", "social", "seo"]);
      const map = Object.fromEntries(((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
      return { contact: (map.contact ?? {}) as ContactSettings, social: (map.social ?? {}) as SocialSettings, seo: (map.seo ?? {}) as SeoSettings };
    },
    { contact: {} as ContactSettings, social: {} as SocialSettings, seo: {} as SeoSettings },
  ),
);

export type HeroContent = { label?: Record<string, string>; title1?: Record<string, string>; title2?: Record<string, string>; text?: Record<string, string>; imageUrl?: string };

export const getContentSection = cache(async <T = Record<string, unknown>>(key: string): Promise<T | null> =>
  safe(async () => {
    const { data } = await publicDb().from("content_sections").select("key,content,status").eq("key", key).eq("status", "published").maybeSingle();
    return ((data as { content?: T } | null)?.content ?? null) as T | null;
  }, null),
);

export async function lookupNames(table: "programs", ids: string[]) {
  if (!ids.length) return {} as Record<string, Program>;
  return safe(async () => {
    const { data } = await publicDb().from(table).select("*").in("id", ids);
    return Object.fromEntries(((data ?? []) as Program[]).map((p) => [p.id, p]));
  }, {} as Record<string, Program>);
}
