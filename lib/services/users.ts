import "server-only";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import { assignableRoles, can } from "@/lib/auth/permissions";
import { ROLES, type Role } from "@/lib/constants";
import type { Profile, SessionUser } from "@/lib/types";
import { sanitizeLike } from "./content";

export async function listUsers(actor: SessionUser, q?: string, role?: string, page = 1, pageSize = 25) {
  if (!can(actor.roles, "users.view")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  let query = db.from("profiles").select("id,email,full_name,applicant_category,organization_name,is_active,created_at", { count: "exact" });
  if (q) {
    const s = sanitizeLike(q);
    query = query.or(`full_name.ilike.%${s}%,email.ilike.%${s}%`);
  }
  if (role && ROLES.includes(role as Role)) {
    const { data: ids } = await db.from("user_roles").select("profile_id").eq("role_code", role);
    query = query.in("id", ((ids ?? []) as { profile_id: string }[]).map((r) => r.profile_id));
  }
  const { data, count } = await query.order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  const users = (data ?? []) as Profile[];
  const { data: roleRows } = users.length ? await db.from("user_roles").select("profile_id,role_code").in("profile_id", users.map((u) => u.id)) : { data: [] };
  return {
    total: count ?? 0,
    items: users.map((u) => ({ ...u, roles: ((roleRows ?? []) as { profile_id: string; role_code: Role }[]).filter((r) => r.profile_id === u.id).map((r) => r.role_code) })),
  };
}

/** Server-side, authorized role changes. Only super_admin can grant/revoke privileged roles. */
export async function setUserRole(actor: SessionUser, profileId: string, role: Role, grant: boolean) {
  if (!can(actor.roles, "users.manage_roles")) throw new ServiceError("validation.forbidden", 403);
  if (!assignableRoles(actor.roles).includes(role)) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  if (grant) {
    const res = await db.from("user_roles").insert({ profile_id: profileId, role_code: role, assigned_by: actor.id });
    if (res.error && res.error.code !== "23505") must(res, "grant role");
    if (role === "expert") await db.from("experts").upsert({ profile_id: profileId, is_active: true, expertise: [] }, { onConflict: "profile_id" });
  } else {
    must(await db.from("user_roles").delete().eq("profile_id", profileId).eq("role_code", role), "revoke role");
    if (role === "expert") await db.from("experts").update({ is_active: false }).eq("profile_id", profileId);
  }
  await audit(actor.id, grant ? "role.granted" : "role.revoked", "profiles", profileId, { role });
}

export async function setUserActive(actor: SessionUser, profileId: string, active: boolean) {
  if (!can(actor.roles, "users.manage_roles")) throw new ServiceError("validation.forbidden", 403);
  if (profileId === actor.id) throw new ServiceError("validation.forbidden", 403);
  const { data: owner } = await adminDb().from("user_roles").select("id").eq("profile_id", profileId).eq("role_code", "super_admin").maybeSingle();
  if (owner) throw new ServiceError("validation.forbidden", 403); // nobody can lock the owner out
  must(await adminDb().from("profiles").update({ is_active: active }).eq("id", profileId), "user active");
  await audit(actor.id, active ? "user.activated" : "user.deactivated", "profiles", profileId);
}

export async function listByRole(role: Role) {
  const db = adminDb();
  const { data } = await db.from("user_roles").select("profile_id").eq("role_code", role);
  const ids = ((data ?? []) as { profile_id: string }[]).map((r) => r.profile_id);
  if (!ids.length) return [];
  const { data: profiles } = await db.from("profiles").select("id,full_name,email").in("id", ids).eq("is_active", true);
  return (profiles ?? []) as Pick<Profile, "id" | "full_name" | "email">[];
}
