import "server-only";
import { cache } from "react";
import { publicDb } from "@/lib/db";
import { ecosystemFallback } from "@/lib/ecosystem";
import type { Locale } from "@/lib/i18n/config";
import { getT, tr } from "@/lib/i18n/messages";
import { modernIfUzbek, modernUzbek, spellings } from "@/lib/i18n/uzbek";
import type { Category, Competition, CompetitionCriterion, CompetitionJuror, EcosystemOrganization, EventItem, Investor, Mentor, NewsItem, Partner, Program, Project } from "@/lib/types";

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

/** Columns that hold plain text without a language: Uzbek ones are shown in the alphabet of the site. */
function respelled<T>(row: T, columns: string[]): T {
  const out = { ...row } as Record<string, unknown>;
  for (const c of columns) {
    const v = out[c];
    if (typeof v === "string") out[c] = modernIfUzbek(v);
    else if (Array.isArray(v)) out[c] = v.map((x) => (typeof x === "string" ? modernIfUzbek(x) : x));
  }
  return out as T;
}
const PROJECT_TEXT = ["tagline", "description", "problem", "solution", "technology_direction", "faculty", "achievements"];
const PERSON_TEXT = ["position", "organization", "availability", "expertise"];

// Columns readable by anon (see column grants in the security migration)
const MENTOR_PUBLIC = "id,slug,full_name,photo_url,position,organization,expertise,experience,languages,availability,bio,status,publish_at,is_demo,created_at,updated_at";
const INVESTOR_PUBLIC = "id,slug,name,investor_type,logo_url,description,industries,stages,website,status,publish_at,is_demo,created_at,updated_at";
const PROJECT_PUBLIC =
  "id,slug,name,tagline,description,problem,solution,industry_code,applicant_category,stage,program_id,technology_direction,logo_url,cover_url,achievements,public_team,media_urls,website,year,is_published,is_featured,published_at,is_demo,created_at,updated_at";

const PROJECT_EXTENDED = `${PROJECT_PUBLIC},short_description,full_description,supporting_org,founder,faculty,mentor_id,demo_url,github_url,telegram_url,instagram_url,app_store_url,google_play_url,video_url,launch_date,display_order`;

type QueryResult = { data: unknown; count?: number | null; error: { message: string; code?: string } | null };
/**
 * Runs a projects query with the extended columns; if the station_platform migration has not been applied
 * yet (42703 = undefined column) it repeats the query with the original columns, so pages never go blank.
 */
async function projectQuery(build: (columns: string, extended: boolean) => PromiseLike<QueryResult>) {
  const res = await build(PROJECT_EXTENDED, true);
  const final = res.error?.code === "42703" ? await build(PROJECT_PUBLIC, false) : res;
  if (final.error) throw new Error(final.error.message);
  const one = (r: unknown) => (r && typeof r === "object" ? respelled(r, PROJECT_TEXT) : r);
  return { ...final, data: Array.isArray(final.data) ? final.data.map(one) : one(final.data) };
}

export const getCategories = cache(async () =>
  safe(async () => {
    const { data } = await publicDb().from("industries").select("code,name_uz,name_en,name_ru,sort_order").order("sort_order", { ascending: true });
    return (data ?? []) as Category[];
  }, [] as Category[]),
);

export function categoryName(categories: Category[], code: string | null, locale: Locale) {
  const c = categories.find((x) => x.code === code);
  if (!c) return null;
  // The table has names in three languages; the standard categories are translated in the dictionaries.
  const t = getT(locale);
  const own = (c as unknown as Record<string, string | undefined>)[`name_${locale}`];
  return (locale === "uz" ? own && modernUzbek(own) : own) || (t.has(`industries.${code}`) ? t(`industries.${code}`) : tr({ uz: c.name_uz, en: c.name_en, ru: c.name_ru }, locale));
}

export type ProjectFilters = {
  q?: string;
  category?: string;
  industry?: string;
  stage?: string;
  program?: string;
  tech?: string;
  year?: string;
  sort?: "featured" | "newest" | "oldest" | "alpha";
  page?: number;
  pageSize?: number;
};

export async function listProjects(filters: ProjectFilters = {}) {
  return safe(
    async () => {
      const pageSize = filters.pageSize ?? 12;
      const page = Math.max(1, filters.page ?? 1);
      const { data, count } = await projectQuery((columns, extended) => {
        let query = publicDb().from("projects").select(columns, { count: "exact" }).eq("is_published", true);
        if (filters.category) query = query.eq("applicant_category", filters.category);
        if (filters.industry) query = query.eq("industry_code", filters.industry);
        if (filters.stage) query = query.eq("stage", filters.stage);
        if (filters.program) query = query.eq("program_id", filters.program);
        if (filters.year && /^\d{4}$/.test(filters.year)) query = query.eq("year", Number(filters.year));
        if (filters.tech) query = query.ilike("technology_direction", `%${sanitizeLike(filters.tech)}%`);
        if (filters.q) {
          query = query.or(spellings(sanitizeLike(filters.q)).flatMap((q) => ["name", "tagline", "description"].map((c) => `${c}.ilike.%${q}%`)).join(","));
        }
        const sort = filters.sort ?? "featured";
        if (sort === "alpha") query = query.order("name", { ascending: true });
        else {
          if (sort === "featured" && extended) query = query.order("display_order", { ascending: true });
          query = query.order("published_at", { ascending: sort === "oldest" });
        }
        return query.range((page - 1) * pageSize, page * pageSize - 1) as unknown as PromiseLike<QueryResult>;
      });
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
    const { data } = await projectQuery((columns, extended) => {
      let query = publicDb().from("projects").select(columns).eq("is_published", true).eq("is_featured", true);
      if (extended) query = query.order("display_order", { ascending: true });
      return query.order("published_at", { ascending: false }).limit(limit) as unknown as PromiseLike<QueryResult>;
    });
    return (data ?? []) as unknown as Project[];
  }, [] as Project[]);
}

export async function getProjectBySlug(slug: string) {
  return safe(async () => {
    const { data } = await projectQuery((columns) => publicDb().from("projects").select(columns).eq("slug", slug).eq("is_published", true).maybeSingle() as unknown as PromiseLike<QueryResult>);
    return (data ?? null) as unknown as Project | null;
  }, null);
}

export async function getRelatedProjects(project: Project, limit = 3) {
  return safe(async () => {
    const { data } = await projectQuery((columns) => publicDb().from("projects").select(columns).eq("is_published", true).neq("id", project.id).eq("industry_code", project.industry_code ?? "").limit(limit) as unknown as PromiseLike<QueryResult>);
    let items = (data ?? []) as unknown as Project[];
    if (items.length < limit) {
      const { data: more } = await projectQuery((columns) => publicDb().from("projects").select(columns).eq("is_published", true).neq("id", project.id).order("published_at", { ascending: false }).limit(limit + 3) as unknown as PromiseLike<QueryResult>);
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
    return visible((data ?? []) as unknown as Mentor[]).map((m) => respelled(m, PERSON_TEXT));
  }, [] as Mentor[]);
}

export async function getMentorBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("mentors").select(MENTOR_PUBLIC).eq("slug", slug).maybeSingle();
    const [mentor] = visible(data ? [data as unknown as Mentor] : []);
    return mentor ? respelled(mentor, PERSON_TEXT) : null;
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

/** Until the ecosystem_organizations migration is applied, the verified starting list from the code is shown. */
export async function listEcosystem() {
  return safe(async () => {
    const { data, error } = await publicDb().from("ecosystem_organizations").select("*").in("status", VISIBLE).eq("is_visible", true).order("sort_order", { ascending: true });
    if (error && ["42P01", "PGRST205"].includes(error.code)) return ecosystemFallback();
    if (error) throw new Error(error.message);
    return visible((data ?? []) as EcosystemOrganization[]);
  }, [] as EcosystemOrganization[]);
}

export async function listEvents(kind: "upcoming" | "past" | "all" = "all", limit?: number) {
  return safe(async () => {
    const { data } = await publicDb().from("events").select("*").in("status", VISIBLE).order("starts_at", { ascending: kind !== "past" });
    const now = Date.now();
    let items = visible((data ?? []) as EventItem[]).map((e) => respelled(e, ["location"]));
    if (kind === "upcoming") items = items.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() >= now);
    if (kind === "past") items = items.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() < now);
    return limit ? items.slice(0, limit) : items;
  }, [] as EventItem[]);
}

export async function getEventBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("events").select("*").eq("slug", slug).maybeSingle();
    const [event] = visible(data ? [data as EventItem] : []);
    return event ? respelled(event, ["location"]) : null;
  }, null);
}

export async function listCompetitions() {
  return safe(async () => {
    const { data } = await publicDb().from("competitions").select("*").in("status", VISIBLE).order("starts_at", { ascending: false });
    return visible((data ?? []) as Competition[]);
  }, [] as Competition[]);
}

export async function getCompetitionBySlug(slug: string) {
  return safe(async () => {
    const { data } = await publicDb().from("competitions").select("*").eq("slug", slug).maybeSingle();
    const item = visible(data ? [data as Competition] : [])[0] ?? null;
    if (!item) return null;
    const [criteria, jury] = await Promise.all([
      publicDb().from("competition_criteria").select("*").eq("competition_id", item.id).order("sort_order", { ascending: true }),
      publicDb().from("competition_jury").select("*").eq("competition_id", item.id).order("sort_order", { ascending: true }),
    ]);
    return { item, criteria: (criteria.data ?? []) as CompetitionCriterion[], jury: (jury.data ?? []) as CompetitionJuror[] };
  }, null);
}

export async function getMentorName(id: string | null | undefined) {
  if (!id) return null;
  return safe(async () => {
    const { data } = await publicDb().from("mentors").select("slug,full_name,status,publish_at").eq("id", id).maybeSingle();
    const m = visible(data ? [data as unknown as Mentor] : [])[0];
    return m ? { slug: m.slug, name: m.full_name } : null;
  }, null);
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
export type SocialSettings = Partial<Record<"telegram" | "instagram" | "linkedin" | "facebook" | "youtube" | "x", string>>;
export type SeoSettings = { title?: string; description?: string };

export const getSiteSettings = cache(async () =>
  safe(
    async () => {
      const { data } = await publicDb().from("site_settings").select("key,value").in("key", ["contact", "social", "seo"]);
      const map = Object.fromEntries(((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
      return { contact: respelled((map.contact ?? {}) as ContactSettings, ["address"]), social: (map.social ?? {}) as SocialSettings, seo: (map.seo ?? {}) as SeoSettings };
    },
    { contact: {} as ContactSettings, social: {} as SocialSettings, seo: {} as SeoSettings },
  ),
);

export type HeroContent = { label?: Record<string, string>; title1?: Record<string, string>; title2?: Record<string, string>; text?: Record<string, string>; imageUrl?: string; images?: string[] };
export type IntroContent = { title?: Record<string, string>; text?: Record<string, string>; images?: string[] };
export type FooterContent = { text?: Record<string, string>; links?: { label: Record<string, string>; url: string }[] };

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
