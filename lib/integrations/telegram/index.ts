import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/db";
import { isTelegramEnabled } from "@/lib/env";
import { rateLimitKey } from "@/lib/security/rate-limit";

/**
 * Phase 2 (Telegram) integration guard rails. Nothing here talks to Telegram yet.
 * Every endpoint under /api/integrations/telegram/* starts with `guardIntegrationRequest`:
 *   1. TELEGRAM_INTEGRATION_ENABLED must be "true"        → otherwise 503 integration_not_configured
 *   2. server-to-server secret must match (timing-safe)   → otherwise 401
 *   3. per-caller rate limit                              → otherwise 429
 * See docs/TELEGRAM_INTEGRATION.md.
 */

export function notConfigured() {
  return NextResponse.json({ error: "integration_not_configured", message: "Telegram integration is not enabled in Phase 1." }, { status: 503 });
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export type GuardResult = { ok: true } | { ok: false; response: NextResponse };

export function guardIntegrationRequest(request: Request, kind: "api" | "webhook"): GuardResult {
  if (!isTelegramEnabled()) return { ok: false, response: notConfigured() };
  const expected = kind === "webhook" ? process.env.TELEGRAM_WEBHOOK_SECRET : process.env.TELEGRAM_INTEGRATION_API_KEY;
  if (!expected || expected.length < 32) return { ok: false, response: notConfigured() };
  const provided = kind === "webhook" ? (request.headers.get("x-telegram-bot-api-secret-token") ?? "") : (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!provided || !safeEqual(provided, expected)) return { ok: false, response: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  if (!rateLimitKey(`tg:${kind}`, 120, 60_000)) return { ok: false, response: NextResponse.json({ error: "rate_limited" }, { status: 429 }) };
  return { ok: true };
}

export function payloadHash(body: unknown) {
  return createHash("sha256").update(JSON.stringify(body)).digest("hex");
}

/** Record an inbound event; returns false when the idempotency key was already processed. */
export async function recordInboundEvent(eventType: string, idempotencyKey: string, body: unknown): Promise<{ fresh: boolean; id?: string }> {
  const res = await adminDb()
    .from("integration_events")
    .insert({ provider: "telegram", direction: "inbound", event_type: eventType, idempotency_key: idempotencyKey, status: "received", payload_hash: payloadHash(body), error: null, related_application_id: null })
    .select("id")
    .single();
  if (res.error?.code === "23505") return { fresh: false };
  if (res.error) throw new Error(res.error.message);
  return { fresh: true, id: (res.data as { id: string }).id };
}

export async function finishInboundEvent(id: string | undefined, status: "processed" | "rejected" | "failed", extra: { error?: string; applicationId?: string } = {}) {
  if (!id) return;
  await adminDb().from("integration_events").update({ status, error: extra.error?.slice(0, 500) ?? null, related_application_id: extra.applicationId ?? null }).eq("id", id);
}

/** Resolve a VERIFIED external account. A Telegram username is never accepted as identity. */
export async function resolveVerifiedAccount(providerUserId: string) {
  const { data } = await adminDb().from("external_accounts").select("id,profile_id,verified_at").eq("provider", "telegram").eq("provider_user_id", providerUserId).maybeSingle();
  const acc = data as { id: string; profile_id: string; verified_at: string | null } | null;
  return acc?.verified_at ? acc : null;
}

// ------------------------------------------------------------------ account linking
export const LINK_CODE_TTL_MIN = 10;

export function hashLinkCode(code: string) {
  return createHash("sha256").update(`tg-link:${code}`).digest("hex");
}

/** Web side: generate a one-time 8-digit code for the signed-in user (shown once, stored hashed). */
export async function createLinkCode(profileId: string) {
  const code = String(randomInt(10_000_000, 99_999_999));
  await adminDb().from("account_link_codes").delete().eq("profile_id", profileId).is("used_at", null);
  await adminDb().from("account_link_codes").insert({ profile_id: profileId, provider: "telegram", code_hash: hashLinkCode(code), expires_at: new Date(Date.now() + LINK_CODE_TTL_MIN * 60_000).toISOString(), used_at: null });
  return code;
}

export const accountLinkSchema = z.object({
  code: z.string().regex(/^\d{8}$/),
  telegram_user_id: z.string().regex(/^\d{1,20}$/),
  telegram_chat_id: z.string().regex(/^-?\d{1,20}$/),
  telegram_username: z.string().max(64).optional(),
});

/** Bot side: consume a code and create/verify the link. */
export async function consumeLinkCode(input: z.infer<typeof accountLinkSchema>) {
  const db = adminDb();
  const { data } = await db.from("account_link_codes").select("*").eq("code_hash", hashLinkCode(input.code)).maybeSingle();
  const row = data as { id: string; profile_id: string; expires_at: string; used_at: string | null } | null;
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) return null;
  await db.from("account_link_codes").update({ used_at: new Date().toISOString() }).eq("id", row.id);
  const res = await db
    .from("external_accounts")
    .upsert(
      { profile_id: row.profile_id, provider: "telegram", provider_user_id: input.telegram_user_id, provider_chat_id: input.telegram_chat_id, provider_username: input.telegram_username ?? null, verified_at: new Date().toISOString() },
      { onConflict: "provider,provider_user_id" },
    )
    .select("id,profile_id")
    .single();
  if (res.error) return null;
  return res.data as { id: string; profile_id: string };
}

// ------------------------------------------------------------------ request schemas (contract)
export const telegramApplicationSchema = z.object({
  external_submission_id: z.string().min(8).max(100),
  telegram_user_id: z.string().regex(/^\d{1,20}$/),
  application: z.record(z.string(), z.unknown()),
});
