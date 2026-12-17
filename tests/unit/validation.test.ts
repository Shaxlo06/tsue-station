import { describe, expect, it } from "vitest";
import { applicationSubmitSchema } from "@/lib/validations/application";
import { EMPTY_APPLICATION } from "@/lib/validations/application";
import { generateReference } from "@/lib/services/applications";

const base = {
  ...EMPTY_APPLICATION,
  full_name: "Ali Valiyev",
  phone: "+998 90 123 45 67",
  email: "ali@example.uz",
  project_name: "Test",
  project_category: "startup",
  industry_code: "edtech",
  current_stage: "idea",
  summary: "Talabalar uchun qisqa va tushunarli tavsif matni",
  problem: "Muammo tavsifi yetarlicha uzun",
  solution: "Yechim tavsifi yetarlicha uzun",
  consent: true,
};

const issues = (v: unknown) => (applicationSubmitSchema.safeParse(v).error?.issues ?? []).map((i) => i.path.join("."));

describe("application validation", () => {
  it("requires the applicant category first", () => {
    expect(issues({ ...base, applicant_category: "" })).toContain("applicant_category");
  });

  it("requires student-specific fields", () => {
    const p = issues({ ...base, applicant_category: "student", faculty: "", details: {} });
    expect(p).toEqual(expect.arrayContaining(["faculty", "details.degreeLevel", "details.academicYear"]));
    expect(issues({ ...base, applicant_category: "student", faculty: "IT", details: { degreeLevel: "bachelor", academicYear: "2" } })).toEqual([]);
  });

  it("requires researcher subtype and research fields", () => {
    const p = issues({ ...base, applicant_category: "researcher", details: {} });
    expect(p).toEqual(expect.arrayContaining(["researcher_subtype"]));
  });

  it("requires partner organization details", () => {
    const p = issues({ ...base, applicant_category: "partner", details: {} });
    expect(p).toEqual(expect.arrayContaining(["details.orgName", "details.representative", "details.proposedCollaboration"]));
  });

  it("requires consent before submission", () => {
    expect(issues({ ...base, applicant_category: "staff", department: "X", position: "Y", consent: false })).toContain("consent");
  });

  it("rejects invalid email and phone", () => {
    const p = issues({ ...base, applicant_category: "partner", email: "nope", phone: "abc", details: { orgName: "A", representative: "B", proposedCollaboration: "C collab" } });
    expect(p).toEqual(expect.arrayContaining(["email", "phone"]));
  });

  it("generates reference numbers in TS-YYYY-XXXXXX format", () => {
    expect(generateReference(new Date("2026-05-01"))).toMatch(/^TS-2026-[A-Z0-9]{6}$/);
  });
});
