import "server-only";
import { randomUUID } from "node:crypto";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import { can } from "@/lib/auth/permissions";
import type { FieldDef, ResourceDef } from "@/lib/admin/resources";
import type { SessionUser } from "@/lib/types";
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
  if (opts.status) query = query.eq("status", opts.status);
  if (opts.q && def.searchCols?.length) {
    const q = sanitizeLike(opts.q);
    query = query.or(def.searchCols.map((c) => `${c}.ilike.%${q}%`).join(","));
  }
  const { data, count } = await query.order(def.orderBy.col, { ascending: def.orderBy.ascending }).range((page - 1) * pageSize, page * pageSize - 1);
  let rows = (data ?? []) as Row[];
  // i18n title search (jsonb) is filtered in memory for simplicity on small content tables
  if (opts.q && !def.searchCols?.length) {
    const q = opts.q.toLowerCase();
    rows = rows.filter((r) => JSON.stringify(r[def.titleField] ?? "").toLowerCase().includes(q));
  }
  return { rows, total: count ?? rows.length, page, pageSize };
}

export async function getResourceRow(actor: SessionUser, def: ResourceDef, id: string) {
  assert(actor, def);
  const { data } = await adminDb().from(def.table).select("*").eq("id", id).maybeSingle();
  return (data ?? null) as Row | null;
}

const MAX_IMAGE = 5 * 1024 * 1024;
const URL_RE = /^https?:\/\/[^\s]+$/i;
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
      const value = { uz: raw(`${field.name}.uz`).slice(0, 20000), en: raw(`${field.name}.en`).slice(0, 20000), ru: raw(`${field.name}.ru`).slice(0, 20000) };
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
      return URL_RE.test(v) ? v.slice(0, 500) : fail();
    }
    case "project": {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return UUID_RE.test(v) ? v : fail();
    }
    case "image": {
      const file = form.get(`${field.name}__file`);
      if (file && typeof file === "object" && "size" in file && file.size > 0) {
        const f = file as File;
        if (!IMAGE_TYPES.includes(f.type)) return fail("validation.fileType");
        if (f.size > MAX_IMAGE) return fail("validation.fileSize");
        const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
        return uploadPublicImage(`cms/${randomUUID()}.${ext}`, Buffer.from(await f.arrayBuffer()), f.type);
      }
      const v = raw(field.name);
      if (!v) return null;
      return v.startsWith("/") || URL_RE.test(v) ? v : fail();
    }
    default: {
      const v = raw(field.name);
      if (!v) return field.required ? fail("validation.required") : null;
      return v.slice(0, field.type === "textarea" ? 20000 : 500);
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
  const db = adminDb();
  const res = id ? await db.from(def.table).update(row).eq("id", id).select("id").single() : await db.from(def.table).insert(row).select("id").single();
  if (res.error?.code === "23505") return { ok: false as const, errors: { slug: "validation.invalid" } };
  const saved = must<{ id: string }>(res, `save ${def.table}`);
  await audit(actor.id, id ? "content.updated" : "content.created", def.table, saved.id);
  return { ok: true as const, id: saved.id };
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
    if (key === "social" && v && typeof v === "string" && !URL_RE.test(v)) throw new ServiceError("validation.invalid");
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
