"use server";

import { randomBytes, createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAppMode, siteUrl } from "@/lib/env";
import { adminDb } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createDemoToken, DEMO_COOKIE } from "@/lib/auth/demo-session";
import { hashPassword, PASSWORD_RULE, verifyPassword } from "@/lib/security/password";
import { rateLimit } from "@/lib/security/rate-limit";
import { runAction, type ActionResult } from "@/lib/actions";
import { ServiceError } from "@/lib/services/errors";
import { audit } from "@/lib/services/audit";
import { isLocale, localePath, type Locale } from "@/lib/i18n/config";

const email = z.string().trim().toLowerCase().email("validation.email").max(200);
const password = z.string().regex(PASSWORD_RULE, "validation.passwordWeak");

function safeNext(next: unknown, locale: Locale) {
  const v = typeof next === "string" ? next : "";
  const path = v.startsWith("/") && !v.startsWith("//") ? v : "/dashboard";
  return localePath(locale, path.replace(/^\/(en|ru)(?=\/|$)/, "") || "/dashboard");
}

function formLocale(form: FormData): Locale {
  const l = String(form.get("locale") ?? "uz");
  return isLocale(l) ? l : "uz";
}

function assertConfigured() {
  if (getAppMode() === "unconfigured") throw new ServiceError("auth.notConfigured", 503);
}

export async function signIn(_: unknown, form: FormData): Promise<ActionResult> {
  const locale = formLocale(form);
  const result = await runAction(async () => {
    assertConfigured();
    if (!(await rateLimit("login", 10, 60_000))) throw new ServiceError("validation.rateLimited");
    const v = z.object({ email, password: z.string().min(1, "validation.required").max(128) }).parse({ email: form.get("email"), password: form.get("password") });
    if (getAppMode() === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password });
      if (error) throw new ServiceError("auth.invalidCredentials");
      return;
    }
    const { data } = await adminDb().from("demo_auth_users").select("*").eq("email", v.email).maybeSingle();
    const user = data as { id: string; password_hash: string } | null;
    if (!user || !verifyPassword(v.password, user.password_hash)) throw new ServiceError("auth.invalidCredentials");
    const { data: profile } = await adminDb().from("profiles").select("is_active").eq("id", user.id).maybeSingle();
    if ((profile as { is_active?: boolean } | null)?.is_active === false) throw new ServiceError("auth.invalidCredentials");
    const { token, maxAge } = createDemoToken(user.id);
    (await cookies()).set(DEMO_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge });
    await audit(user.id, "auth.sign_in", "profiles", user.id);
  });
  if (result.ok) redirect(safeNext(form.get("next"), locale));
  return result;
}

const registerSchema = z
  .object({ full_name: z.string().trim().min(3, "validation.required").max(200), email, password, confirm: z.string(), consent: z.literal("on", { message: "validation.consent" }) })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "validation.passwordMismatch" });

export async function signUp(_: unknown, form: FormData): Promise<ActionResult> {
  const locale = formLocale(form);
  return runAction(async () => {
    assertConfigured();
    if (!(await rateLimit("register", 5, 60_000))) throw new ServiceError("validation.rateLimited");
    const v = registerSchema.parse(Object.fromEntries(form));
    if (getAppMode() === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.signUp({
        email: v.email,
        password: v.password,
        options: { data: { full_name: v.full_name, locale }, emailRedirectTo: `${siteUrl()}/api/auth/callback?next=${encodeURIComponent(localePath(locale, "/dashboard"))}` },
      });
      if (error) throw new ServiceError(/registered|exists/i.test(error.message) ? "auth.emailTaken" : "validation.generic");
      return;
    }
    const db = adminDb();
    const { data: exists } = await db.from("demo_auth_users").select("id").eq("email", v.email).maybeSingle();
    if (exists) throw new ServiceError("auth.emailTaken");
    const { data: created } = await db.from("demo_auth_users").insert({ email: v.email, password_hash: hashPassword(v.password), verified_at: new Date().toISOString() }).select("id").single();
    const id = (created as { id: string }).id;
    await db.from("profiles").insert({ id, email: v.email, full_name: v.full_name, phone: null, applicant_category: null, researcher_subtype: null, organization_name: null, faculty: null, department: null, position: null, locale, avatar_url: null, is_active: true });
    await db.from("user_roles").insert({ profile_id: id, role_code: "applicant", assigned_by: null });
  }, getAppMode() === "supabase" ? "auth.registered" : "auth.registeredDemo");
}

export async function requestPasswordReset(_: unknown, form: FormData): Promise<ActionResult<{ demoLink?: string }>> {
  const locale = formLocale(form);
  return runAction(async () => {
    assertConfigured();
    if (!(await rateLimit("reset", 3, 60_000))) throw new ServiceError("validation.rateLimited");
    const value = email.parse(form.get("email"));
    if (getAppMode() === "supabase") {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.resetPasswordForEmail(value, { redirectTo: `${siteUrl()}/api/auth/callback?next=${encodeURIComponent(localePath(locale, "/reset-password"))}` });
      return {};
    }
    const { data } = await adminDb().from("demo_auth_users").select("id").eq("email", value).maybeSingle();
    if (!data) return {};
    const token = randomBytes(24).toString("base64url");
    await adminDb().from("demo_reset_tokens").insert({ user_id: (data as { id: string }).id, token_hash: createHash("sha256").update(token).digest("hex"), expires_at: new Date(Date.now() + 30 * 60_000).toISOString(), used_at: null });
    const host = (await headers()).get("host") ?? "localhost:3000";
    return { demoLink: `http://${host}${localePath(locale, "/reset-password")}?token=${token}` };
  }, "auth.forgotSent");
}

export async function resetPassword(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    assertConfigured();
    const v = z
      .object({ password, confirm: z.string(), token: z.string().optional() })
      .refine((x) => x.password === x.confirm, { path: ["confirm"], message: "validation.passwordMismatch" })
      .parse({ password: form.get("password"), confirm: form.get("confirm"), token: form.get("token") || undefined });
    if (getAppMode() === "supabase") {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.updateUser({ password: v.password });
      if (error) throw new ServiceError("validation.generic");
      return;
    }
    const hash = createHash("sha256").update(v.token ?? "").digest("hex");
    const db = adminDb();
    const { data } = await db.from("demo_reset_tokens").select("*").eq("token_hash", hash).maybeSingle();
    const row = data as { id: string; user_id: string; expires_at: string; used_at: string | null } | null;
    if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) throw new ServiceError("validation.invalid");
    await db.from("demo_reset_tokens").update({ used_at: new Date().toISOString() }).eq("id", row.id);
    await db.from("demo_auth_users").update({ password_hash: hashPassword(v.password) }).eq("id", row.user_id);
  }, "auth.resetDone");
}

export async function signOut(form: FormData) {
  const locale = formLocale(form);
  if (getAppMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } else {
    (await cookies()).delete(DEMO_COOKIE);
  }
  redirect(localePath(locale, "/"));
}
