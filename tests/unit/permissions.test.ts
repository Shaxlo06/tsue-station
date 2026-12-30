import { describe, expect, it } from "vitest";
import { assignableRoles, can, ROLE_PERMISSIONS } from "@/lib/auth/permissions";
import { ROLES } from "@/lib/constants";

describe("role-based access", () => {
  it("defines permissions for every role", () => {
    for (const r of ROLES) expect(ROLE_PERMISSIONS[r]).toBeDefined();
  });

  it("applicants have no staff permissions", () => {
    expect(can(["applicant"], "admin.access")).toBe(false);
    expect(can(["applicant"], "applications.view_all")).toBe(false);
  });

  it("experts and mentors cannot access the admin panel", () => {
    expect(can(["expert"], "admin.access")).toBe(false);
    expect(can(["expert"], "evaluations.submit")).toBe(true);
    expect(can(["mentor"], "admin.access")).toBe(false);
  });

  it("only super admins can grant privileged roles", () => {
    expect(assignableRoles(["super_admin"])).toContain("admin");
    expect(assignableRoles(["super_admin"])).not.toContain("super_admin");
    expect(assignableRoles(["admin"])).not.toContain("admin");
    expect(assignableRoles(["admin"])).not.toContain("super_admin");
    expect(assignableRoles(["admin"])).not.toContain("incubation_manager");
    expect(assignableRoles(["incubation_manager"])).toEqual([]);
    expect(assignableRoles(["applicant"])).toEqual([]);
  });

  it("investors only get investor permissions", () => {
    expect(ROLE_PERMISSIONS.investor).toEqual(["investor.request"]);
  });
});
