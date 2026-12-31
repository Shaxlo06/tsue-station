import "server-only";
import { randomUUID } from "node:crypto";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import { can } from "@/lib/auth/permissions";
import type { FieldDef, ResourceDef } from "@/lib/admin/resources";
import type { SessionUser } from "@/lib/types";
import { localizedField } from "@/lib/i18n/config";
import { modernUzbek, spellings } from "@/lib/i18n/uzbek";
import { tr } from "@/lib/i18n/translate";
import { slugify } from "@/lib/utils";
import { IMAGE_TYPES } from "@/lib/constants";
import { uploadPublicImage } from "@/lib/storage";
import { sanitizeLike } from "./content";

type Row = Record<string, unknown>;

function assert(actor: SessionUser, def: ResourceDef) {
  if (!can(actor.roles, def.permission)) throw new ServiceError("validation.forbidden", 403);
}

export async function listResource(actor: SessionUser, def: ResourceDef, opts: { q?: string; page?: number; pageSize?: number; status?: string }) {
  assert(actor, def);
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = opts.pageSize ?? 20;
  let query = adminDb().from(def.table).select("*", { count: "exact" });
  if (def.filter) query = query.eq(def.filter.col, def.filter.value);
  if (opts.status && def.statusOptions?.includes(opts.status)) {
    if (def.key !== "startups") query = query.eq("status", opts.status);
    else if (opts.status === "published") query = query.eq("is_published", true);
    else query = query.eq("is_published", false).eq("is_archived", opts.status === "archived");
  }
  if (opts.q && def.searchCols?.length) {
    const words = spellings(sanitizeLike(opts.q));
    query = query.or(def.searchCols.flatMap((c) => words.map((q) => `${c}.ilike.%${q}%`)).join(","));
  }
  const { data, count } = await query.order(def.orderBy.col, { ascending: def.orderBy.ascending }).range((page - 1) * pageSize, page * pageSize - 1);
  let rows = ((data ?? []) as Row[]).map((r) => withVirtual(def, r));
  // i18n title search (jsonb) is filtered in memory for simplicity on small content tables
  if (opts.q && !def.searchCols?.length) {
    const q = opts.q.toLowerCase(), modern = modernUzbek(opts.q).toLowerCase();
    rows = rows.filter((r) => { const title = JSON.stringify(r[def.titleField] ?? ""); return title.toLowerCase().includes(q) || modernUzbek(title).toLowerCase().includes(modern); });
  }
  return { rows, total: count ?? rows.length, page, pageSize };
}

export async function getResourceRow(actor: SessionUser, def: ResourceDef, id: string) {
  assert(actor, def);
  const { data } = await adminDb().from(def.table).select("*").eq("id", id).maybeSingle();
  return data ? withVirtual(def, data as Row) : null;
}

/** Computes form-only values; also carries text of application-born projects into the localized fields. */
function withVirtual(def: ResourceDef, row: Row): Row {
  if (def.key !== "startups") return row;
  const localized = (value: unknown, fallback: unknown) => {
    const v = (value ?? {}) as Record<string, string>;
    return Object.values(v).some(Boolean) ? v : { uz: String(fallback ?? "") };
  };
  return {
    ...row,
    publication: row.is_published ? "published" : row.is_archived ? "archived" : "draft",
    short_description: localized(row.short_description, row.tagline),
    full_description: localized(row.full_description, row.description),
  };
}

/** Options for "relation" selects, keyed by field name. */
export async function relationOptions(def: ResourceDef) {
  const fields = def.fields.filter((f) => f.relation);
  const lists = await Promise.all(fields.map(async (f) => {
    const { table, value, label } = f.relation!;
    const { data } = await adminDb().from(table).select(`${value},${label}`).limit(500);
    return ((data ?? []) as unknown as Row[]).map((r) => {
      const l = r[label];
      return { value: String(r[value]), label: l && typeof l === "object" ? tr(l as Record<string, string>, "uz") || "—" : label === "name_uz" ? modernUzbek(String(l ?? "—")) : String(l ?? "—") };
    }).sort((a, b) => a.label.localeCompare(b.label));
  }));
  return Object.fromEntries(fields.map((f, i) => [f.name, lists[i]]));
}

/** Vercel rejects request bodies above 4.5 MB, so images are capped below that. */
export const MAX_IMAGE = 4 * 1024 * 1024;

export function isHttpUrl(value: string) {
  if (/\s/.test(value)) return false;
  try {
    const u = new URL(value);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") && !u.username && !u.password;
  } catch {
    return false;
  }
}

/** next/image only serves our own origin and Supabase Storage; other hosts would break the page. */
export function isServableImage(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return Boolean(storage) && isHttpUrl(value) && new URL(value).origin === new URL(storage!).origin;
}

/** The declared MIME type is client-controlled: check the file signature as well. */
export function sniffImage(b: Buffer): { type: string; ext: string } | null {
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return { type: "image/png", ext: "png" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

export async function storeImage(f: File): Promise<{ url: string } | { error: string }> {
  if (!IMAGE_TYPES.includes(f.type)) return { error: "validation.fileType" };
  if (f.size > MAX_IMAGE) return { error: "validation.imageSize" };
  const bytes = Buffer.from(await f.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return { error: "validation.fileType" };
  return { url: await uploadPublicImage(`cms/${randomUUID()}.${kind.ext}`, bytes, kind.type) };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f-]{36}$/i;

/** Tashkent is UTC+5 without DST; datetime-local values are interpreted in Tashkent time. */
export function tashkentToIso(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(local)) return null;
  const d = new Date(`${local.slice(0, 16)}:00+05:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function fieldValue(field: FieldDef, form: FormData, row: Row, errors: Record<string, string>): Promise<unknown> {
  const raw = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const fail = (key = "validation.invalid") => {
    errors[field.name] = key;
    return null;
  };
  switch (field.type) {
    case "i18n":
    case "i18n-textarea": {
      const value = localizedField(form, field.name, 20000);
      if (field.required && !value.uz) return fail("validation.required");
      return value;
    }
    case "boolean":
      return form.get(field.name) === "on" || form.get(field.name) === "true";
    case "number": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      const n = Number(v.replace(/\s/g, ""));
      return Number.isFinite(n) ? n : fail("validation.number");
    }
    case "date": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : fail();
    }
    case "datetime": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return tashkentToIso(v) ?? fail();
    }
    case "select": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return field.options?.includes(v) ? v : fail();
    }
    case "tags":
      return raw(field.name)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);
    case "slug": {
      let v = raw(field.name);
      if (!v && field.slugFrom) {
        const src = row[field.slugFrom];
        v = slugify(typeof src === "object" && src ? String((src as Record<string, string>).uz || (src as Record<string, string>).en || "") : String(src ?? ""));
      }
      v = slugify(v);
      return /^[a-z0-9а-яё-]{1,80}$/.test(v) ? v : fail("validation.required");
    }
    case "email": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return EMAIL_RE.test(v) ? v.slice(0, 200) : fail("validation.email");
    }
    case "url": {
      const v = raw(field.name);
      if (!v) return null;
      return isHttpUrl(v) && v.length <= 500 ? v : fail("validation.url");
    }
    case "relation": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return (field.relation!.value === "id" ? UUID_RE : /^[a-z0-9а-яё_-]{1,80}$/).test(v) ? v : fail();
    }
    case "lines":
      return raw(field.name).split("\n").map((x) => x.trim().slice(0, 300)).filter(Boolean).slice(0, 30);
    case "team":
      return raw(field.name).split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30).map((line) => {
        const [name, ...role] = line.split(/\s+[—–-]\s+/);
        return { name: name.slice(0, 200), role: role.join(" — ").slice(0, 200) };
      });
    case "project": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return UUID_RE.test(v) ? v : fail();
    }
    case "image": {
      const file = form.get(`${field.name}__file`);
      if (file && typeof file === "object" && "size" in file && file.size > 0) {
        const stored = await storeImage(file as File);
        return "error" in stored ? fail(stored.error) : stored.url;
      }
      const v = raw(field.name);
      if (!v) return null;
      return isServableImage(v) ? v : fail("validation.imageHost");
    }
    default: {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return (field.name.endsWith("_uz") ? modernUzbek(v) : v).slice(0, field.type === "textarea" ? 20000 : 500);
    }
  }
}

export async function saveResource(actor: SessionUser, def: ResourceDef, id: string | null, form: FormData) {
  assert(actor, def);
  if (def.readOnly || (!id && def.allowCreate === false)) throw new ServiceError("validation.forbidden", 403);
  const row: Row = {};
  const errors: Record<string, string> = {};
  // non-slug fields first so slugs can derive from titles
  for (const field of def.fields.filter((f) => f.type !== "slug")) row[field.name] = await fieldValue(field, form, row, errors);
  for (const field of def.fields.filter((f) => f.type === "slug")) row[field.name] = await fieldValue(field, form, row, errors);
  if (row.status === "scheduled" && !row.publish_at) errors.publish_at = "validation.required";
  // Publishing without an explicit publication date stamps the current time (news ordering, sitemaps).
  if (def.fields.some((f) => f.name === "published_at") && row.status === "published" && !row.published_at) row.published_at = new Date().toISOString();
  if (Object.keys(errors).length) return { ok: false as const, errors };
  // Empty number inputs mean "use the database default"; these columns are NOT NULL.
  for (const f of def.fields) if (f.type === "number" && !f.required && row[f.name] === null && (f.name === "sort_order" || f.name === "display_order")) row[f.name] = 100;
  if (def.key === "startups") {
    const text = (v: unknown) => { const o = v as Record<string, string>; return o.uz || o.en || o.ru || null; };
    row.is_published = row.publication === "published";
    row.is_archived = row.publication === "archived";
    row.is_featured = Boolean(row.is_featured) && row.is_published;
    // Plain-text columns stay in sync: search and the application workflow read them.
    row.tagline = text(row.short_description);
    row.description = text(row.full_description);
    if (row.launch_date) row.year = Number(String(row.launch_date).slice(0, 4));
    if (row.is_published && !id) row.published_at = new Date().toISOString();
    delete row.publication;
  }
  const db = adminDb();
  const res = id ? await db.from(def.table).update(row).eq("id", id).select("id").single() : await db.from(def.table).insert(row).select("id").single();
  if (res.error?.code === "23505") return { ok: false as const, errors: { slug: "validation.invalid" } };
  if (res.error && isMissingSchema(res.error.code)) throw new ServiceError("validation.schemaOutdated", 503);
  const saved = must<{ id: string }>(res, `save ${def.table}`);
  await audit(actor.id, id ? "content.updated" : "content.created", def.table, saved.id);
  return { ok: true as const, id: saved.id };
}

/** 42703 / 42P01: undefined column / table; PGRST204 / PGRST205: the same reported by PostgREST. */
export function isMissingSchema(code?: string) {
  return Boolean(code) && ["42703", "42P01", "PGRST204", "PGRST205"].includes(code!);
}

export async function setStartupFlags(actor: SessionUser, id: string, change: "publish" | "unpublish" | "archive" | "feature" | "unfeature") {
  if (!can(actor.roles, "projects.publish")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data } = await db.from("projects").select("id,is_published,published_at").eq("id", id).maybeSingle();
  const current = data as { is_published: boolean; published_at: string | null } | null;
  if (!current) throw new ServiceError("validation.invalid", 404);
  if (change === "feature" && !current.is_published) throw new ServiceError("admin.startup.featureNeedsPublish");
  const fields = {
    publish: { is_published: true, is_archived: false, published_at: current.published_at ?? new Date().toISOString() },
    unpublish: { is_published: false, is_featured: false },
    archive: { is_published: false, is_featured: false, is_archived: true },
    feature: { is_featured: true },
    unfeature: { is_featured: false },
  }[change];
  const res = await db.from("projects").update(fields).eq("id", id);
  if (res.error) throw new ServiceError(isMissingSchema(res.error.code) ? "validation.schemaOutdated" : "validation.generic");
  await audit(actor.id, `startup.${change}`, "projects", id);
}

/** Moves a startup one place up or down and renumbers the list 1..n. */
export async function moveStartup(actor: SessionUser, id: string, direction: -1 | 1) {
  if (!can(actor.roles, "projects.publish")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data, error } = await db.from("projects").select("id,display_order,name").order("display_order", { ascending: true }).order("name", { ascending: true });
  if (error) throw new ServiceError(isMissingSchema(error.code) ? "validation.schemaOutdated" : "validation.generic");
  const rows = (data ?? []) as { id: string; display_order: number }[];
  const from = rows.findIndex((r) => r.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= rows.length) return;
  [rows[from], rows[to]] = [rows[to], rows[from]];
  const changed = rows.map((r, i) => ({ id: r.id, old: r.display_order, next: i + 1 })).filter((r) => r.old !== r.next);
  const results = await Promise.all(changed.map((r) => db.from("projects").update({ display_order: r.next }).eq("id", r.id)));
  if (results.some((r) => r.error)) throw new ServiceError("validation.generic");
  await audit(actor.id, "startup.reordered", "projects", id);
}

export async function deleteResource(actor: SessionUser, def: ResourceDef, id: string) {
  assert(actor, def);
  if (def.readOnly) throw new ServiceError("validation.forbidden", 403);
  const res = await adminDb().from(def.table).delete().eq("id", id);
  if (res.error) throw new ServiceError("validation.generic", 409);
  await audit(actor.id, "content.deleted", def.table, id);
}

// ------------------------------------------------------------------ settings & sections
export async function getSettings(actor: SessionUser) {
  if (!can(actor.roles, "admin.access")) throw new ServiceError("validation.forbidden", 403);
  const { data } = await adminDb().from("site_settings").select("key,value");
  return Object.fromEntries(((data ?? []) as { key: string; value: Record<string, string> }[]).map((r) => [r.key, r.value ?? {}]));
}

export async function saveSettings(actor: SessionUser, key: "contact" | "social" | "seo" | "uploads", value: Record<string, string | number>) {
  if (!can(actor.roles, "settings.manage")) throw new ServiceError("validation.forbidden", 403);
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === "string" && v.length > 500) throw new ServiceError("validation.invalid");
    if (key === "social" && v && typeof v === "string" && !isHttpUrl(v)) throw new ServiceError("validation.invalid");
    if (key === "contact" && k === "email" && v && !EMAIL_RE.test(String(v))) throw new ServiceError("validation.email");
  }
  must(await adminDb().from("site_settings").upsert({ key, value, updated_by: actor.id }, { onConflict: "key" }), "settings");
  await audit(actor.id, "settings.updated", "site_settings", key);
}

export async function getSection(key: string) {
  const { data } = await adminDb().from("content_sections").select("*").eq("key", key).maybeSingle();
  return (data as { content: Record<string, unknown>; status: string } | null) ?? null;
}

export async function saveSection(actor: SessionUser, key: string, content: Record<string, unknown>, status: "draft" | "published") {
  if (!can(actor.roles, "content.manage")) throw new ServiceError("validation.forbidden", 403);
  must(await adminDb().from("content_sections").upsert({ key, content, status, updated_by: actor.id }, { onConflict: "key" }), "section");
  await audit(actor.id, "content.section_updated", "content_sections", key);
}
