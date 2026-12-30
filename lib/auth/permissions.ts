import type { Role } from "@/lib/constants";

/** Single source of truth for application-level permissions (mirrored by RLS helpers in SQL). */
export const PERMISSIONS = [
  "admin.access",
  "applications.view_all",
  "applications.review",
  "applications.assign",
  "projects.manage",
  "projects.publish",
  "evaluations.manage",
  "evaluations.submit",
  "mentorship.manage",
  "mentorship.conduct",
  "content.manage",
  "users.view",
  "users.manage_roles",
  "roles.assign_privileged",
  "reports.view",
  "settings.manage",
  "integrations.manage",
  "notifications.send",
  "investor.request",
  "partner.propose",
  "audit.view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const STAFF: Permission[] = [
  "admin.access",
  "applications.view_all",
  "applications.review",
  "applications.assign",
  "projects.manage",
  "projects.publish",
  "evaluations.manage",
  "mentorship.manage",
  "content.manage",
  "users.view",
  "reports.view",
  "notifications.send",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [...PERMISSIONS],
  admin: [...STAFF, "users.manage_roles", "settings.manage", "audit.view"],
  incubation_manager: STAFF,
  expert: ["evaluations.submit"],
  mentor: ["mentorship.conduct"],
  investor: ["investor.request"],
  partner_representative: ["partner.propose"],
  applicant: [],
};

export function can(roles: readonly Role[] | undefined, permission: Permission): boolean {
  return (roles ?? []).some((r) => ROLE_PERMISSIONS[r]?.includes(permission));
}

/** Which roles an actor may grant/revoke. super_admin is never assignable here: there is one, set in the database. */
export function assignableRoles(actorRoles: readonly Role[]): Role[] {
  if (actorRoles.includes("super_admin")) return ["admin", "incubation_manager", "expert", "mentor", "investor", "partner_representative", "applicant"];
  if (actorRoles.includes("admin")) return ["expert", "mentor", "investor", "partner_representative", "applicant"];
  return [];
}
