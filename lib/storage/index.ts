import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getAppMode } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { demoDataDir } from "@/lib/db";
import { signValue } from "@/lib/auth/demo-session";

export const PRIVATE_BUCKET = "application-documents";
export const PUBLIC_BUCKET = "public-media";

export type UploadTarget =
  | { mode: "supabase"; bucket: string; path: string; token: string; signedUrl: string }
  | { mode: "demo"; path: string; url: string };

function demoPath(bucket: string, objectPath: string) {
  const root = path.join(demoDataDir(), "storage", bucket);
  const full = path.resolve(root, objectPath);
  if (!full.startsWith(path.resolve(root))) throw new Error("invalid path");
  return full;
}

/** Demo-only signed token: bucket|path|exp|op */
export function demoToken(bucket: string, objectPath: string, op: "put" | "get", ttlSec = 600) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const payload = Buffer.from(JSON.stringify({ b: bucket, p: objectPath, e: exp, o: op })).toString("base64url");
  return `${payload}.${signValue(payload)}`;
}

export function verifyDemoStorageToken(token: string, op: "put" | "get"): { bucket: string; path: string } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig || signValue(payload) !== sig) return null;
  const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { b: string; p: string; e: number; o: string };
  if (data.o !== op || data.e < Date.now() / 1000) return null;
  return { bucket: data.b, path: data.p };
}

export async function createUploadTarget(bucket: string, objectPath: string): Promise<UploadTarget> {
  if (getAppMode() === "supabase") {
    const { data, error } = await createSupabaseAdminClient().storage.from(bucket).createSignedUploadUrl(objectPath);
    if (error || !data) throw new Error(error?.message ?? "upload url failed");
    return { mode: "supabase", bucket, path: data.path, token: data.token, signedUrl: data.signedUrl };
  }
  return { mode: "demo", path: objectPath, url: `/api/storage/demo?token=${encodeURIComponent(demoToken(bucket, objectPath, "put"))}` };
}

export async function statObject(bucket: string, objectPath: string): Promise<{ size: number } | null> {
  if (getAppMode() === "supabase") {
    const dir = objectPath.split("/").slice(0, -1).join("/");
    const name = objectPath.split("/").pop()!;
    const { data } = await createSupabaseAdminClient().storage.from(bucket).list(dir, { search: name, limit: 5 });
    const obj = data?.find((o) => o.name === name);
    return obj ? { size: Number((obj.metadata as { size?: number } | null)?.size ?? 0) } : null;
  }
  const full = demoPath(bucket, objectPath);
  return fs.existsSync(full) ? { size: fs.statSync(full).size } : null;
}

export function writeDemoObject(bucket: string, objectPath: string, bytes: Buffer) {
  const full = demoPath(bucket, objectPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, bytes);
}

export function readDemoObject(bucket: string, objectPath: string): Buffer | null {
  const full = demoPath(bucket, objectPath);
  return fs.existsSync(full) ? fs.readFileSync(full) : null;
}

export async function signedDownloadUrl(bucket: string, objectPath: string, ttlSec = 300): Promise<string | null> {
  if (getAppMode() === "supabase") {
    const { data } = await createSupabaseAdminClient().storage.from(bucket).createSignedUrl(objectPath, ttlSec, { download: true });
    return data?.signedUrl ?? null;
  }
  return `/api/storage/demo?token=${encodeURIComponent(demoToken(bucket, objectPath, "get", ttlSec))}`;
}

export async function removeObject(bucket: string, objectPath: string) {
  if (getAppMode() === "supabase") {
    await createSupabaseAdminClient().storage.from(bucket).remove([objectPath]);
    return;
  }
  const full = demoPath(bucket, objectPath);
  if (fs.existsSync(full)) fs.unlinkSync(full);
}

/** Upload a small public image (CMS covers/logos) from a server action and return its public URL. */
export async function uploadPublicImage(objectPath: string, bytes: Buffer, contentType: string): Promise<string> {
  if (getAppMode() === "supabase") {
    const client = createSupabaseAdminClient();
    const { error } = await client.storage.from(PUBLIC_BUCKET).upload(objectPath, bytes, { contentType, upsert: false });
    if (error) throw new Error(error.message);
    return client.storage.from(PUBLIC_BUCKET).getPublicUrl(objectPath).data.publicUrl;
  }
  writeDemoObject(PUBLIC_BUCKET, objectPath, bytes);
  return `/api/media/${objectPath}`;
}

export type MediaObject = { path: string; url: string; size: number; createdAt: string | null };

/** Files uploaded through the admin panel (public-media/cms). */
export async function listPublicMedia(limit = 48, offset = 0): Promise<MediaObject[]> {
  if (getAppMode() === "supabase") {
    const bucket = createSupabaseAdminClient().storage.from(PUBLIC_BUCKET);
    const { data, error } = await bucket.list("cms", { limit, offset, sortBy: { column: "created_at", order: "desc" } });
    if (error) throw new Error(error.message);
    return (data ?? []).filter((o) => o.id).map((o) => ({ path: `cms/${o.name}`, url: bucket.getPublicUrl(`cms/${o.name}`).data.publicUrl, size: Number((o.metadata as { size?: number } | null)?.size ?? 0), createdAt: o.created_at ?? null }));
  }
  const dir = demoPath(PUBLIC_BUCKET, "cms");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).map((name) => ({ name, stat: fs.statSync(path.join(dir, name)) })).sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs).slice(offset, offset + limit)
    .map(({ name, stat }) => ({ path: `cms/${name}`, url: `/api/media/cms/${name}`, size: stat.size, createdAt: stat.mtime.toISOString() }));
}
