import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAppMode } from "@/lib/env";
import { adminDb } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DEMO_COOKIE, verifyDemoToken } from "./demo-session";
import { can, type Permission } from "./permissions";
import type { Profile, SessionUser } from "@/lib/types";
import type { Role } from "@/lib/constants";
import { localePath, type Locale } from "@/lib/i18n/config";

async function currentUserId(): Promise<{ id: string; email: string } | null> {
  const mode = getAppMode();
  if (mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
  }
  if (mode === "demo") {
    const store = await cookies();
    const id = verifyDemoToken(store.get(DEMO_COOKIE)?.value);
    if (!id) return null;
    const { data } = await adminDb().from("demo_auth_users").select("id,email").eq("id", id).maybeSingle();
    return data ? { id, email: String((data as { email: string }).email) } : null;
  }
  return null;
}

/** Current session (deduplicated per request). Roles are always read from the database. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const user = await currentUserId();
  if (!user) return null;
  const db = adminDb();
  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("user_roles").select("role_code").eq("profile_id", user.id),
  ]);
  if (!profile || (profile as Profile).is_active === false) return null;
  const roles = ((roleRows ?? []) as { role_code: Role }[]).map((r) => r.role_code);
  return { id: user.id, email: user.email, profile: profile as Profile, roles };
});

export class AuthError extends Error {
  constructor(public kind: "unauthenticated" | "forbidden") {
    super(kind);
  }
}

/** For server actions / route handlers: throws AuthError. */
export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new AuthError("unauthenticated");
  return session;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const session = await requireUser();
  if (!can(session.roles, permission)) throw new AuthError("forbidden");
  return session;
}

/** For pages: redirects to login. */
export async function requirePageSession(locale: Locale, next?: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(`${localePath(locale, "/login")}${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return session;
}

export async function requirePagePermission(locale: Locale, permission: Permission): Promise<SessionUser> {
  const session = await requirePageSession(locale);
  if (!can(session.roles, permission)) redirect(localePath(locale, "/dashboard?denied=1"));
  return session;
}
