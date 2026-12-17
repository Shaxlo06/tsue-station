import { beforeEach, describe, expect, it } from "vitest";
import { __setDemoTables, getDemoDb } from "@/lib/db";
import type { Tables } from "@/lib/db/memory";
import { canTransition, changeApplicationStatus, updateProjectPublication } from "@/lib/services/workflow";
import { saveDraft, submitApplication } from "@/lib/services/applications";
import { computeTotal } from "@/lib/services/evaluations";
import type { SessionUser } from "@/lib/types";

process.env.DEMO_PERSIST = "false";

const admin = { id: "00000000-0000-4000-8000-0000000000a1", email: "a@x", roles: ["admin"], profile: {} } as unknown as SessionUser;
const applicant = { id: "00000000-0000-4000-8000-0000000000b1", email: "b@x", roles: ["applicant"], profile: {} } as unknown as SessionUser;

let tables: Tables;
beforeEach(() => {
  tables = { profiles: [{ id: applicant.id, email: "b@x", full_name: "B" }, { id: admin.id, email: "a@x", full_name: "A" }] };
  __setDemoTables(tables);
});

const fullDraft = {
  applicant_category: "staff" as const,
  full_name: "Ali Valiyev",
  phone: "+998901234567",
  email: "ali@example.uz",
  department: "Kafedra",
  position: "Dotsent",
  project_name: "Workflow test",
  project_category: "startup",
  industry_code: "fintech",
  current_stage: "mvp",
  summary: "Talabalar uchun qisqa va tushunarli tavsif matni",
  problem: "Muammo tavsifi yetarlicha uzun",
  solution: "Yechim tavsifi yetarlicha uzun",
  team_members: [{ name: "Ali", role: "CEO", experience: "" }],
  consent: true,
};

describe("application workflow", () => {
  it("allows only defined staff transitions", () => {
    expect(canTransition("submitted", "under_review")).toBe(true);
    expect(canTransition("draft", "approved")).toBe(false);
    expect(canTransition("approved", "rejected")).toBe(false);
    expect(canTransition("withdrawn", "under_review")).toBe(false);
  });

  it("submits, records history, notifies, and approval creates an UNPUBLISHED project", async () => {
    const draft = await saveDraft(applicant, fullDraft as never, null);
    expect(draft.status).toBe("draft");
    const submitted = await submitApplication(applicant, draft.id);
    expect(submitted.status).toBe("submitted");
    expect(tables.project_status_history.some((h) => h.to_value === "submitted" && h.from_value === "draft")).toBe(true);

    await changeApplicationStatus(admin, draft.id, "under_review");
    await changeApplicationStatus(admin, draft.id, "approved");
    const app = tables.applications.find((a) => a.id === draft.id)!;
    expect(app.status).toBe("approved");
    const project = tables.projects.find((p) => p.application_id === draft.id)!;
    expect(project).toBeDefined();
    expect(project.is_published).toBe(false);
    expect(project.owner_id).toBe(applicant.id);
    // confidential fields are not copied to the public project
    expect(project.problem).toBeNull();
    expect(tables.notifications.filter((n) => n.profile_id === applicant.id).length).toBeGreaterThanOrEqual(3);
    expect(tables.project_status_history.filter((h) => h.application_id === draft.id)).toHaveLength(3);
  });

  it("requires a comment when requesting revision", async () => {
    const draft = await saveDraft(applicant, fullDraft as never, null);
    await submitApplication(applicant, draft.id);
    await expect(changeApplicationStatus(admin, draft.id, "revision_requested")).rejects.toMatchObject({ key: "validation.required" });
    await changeApplicationStatus(admin, draft.id, "revision_requested", "Moliyaviy rejani to‘ldiring");
    expect(tables.applications.find((a) => a.id === draft.id)!.revision_comment).toBe("Moliyaviy rejani to‘ldiring");
  });

  it("rejects staff actions from applicants and invalid transitions", async () => {
    const draft = await saveDraft(applicant, fullDraft as never, null);
    await expect(changeApplicationStatus(applicant, draft.id, "approved")).rejects.toMatchObject({ key: "validation.forbidden" });
    await expect(changeApplicationStatus(admin, draft.id, "approved")).rejects.toMatchObject({ key: "validation.invalid" });
  });

  it("prevents other users from reading or submitting someone else's application", async () => {
    const draft = await saveDraft(applicant, fullDraft as never, null);
    const other = { ...applicant, id: "00000000-0000-4000-8000-0000000000c1" } as SessionUser;
    await expect(submitApplication(other, draft.id)).rejects.toMatchObject({ key: "validation.forbidden" });
  });

  it("publishing requires an explicit admin action", async () => {
    const draft = await saveDraft(applicant, fullDraft as never, null);
    await submitApplication(applicant, draft.id);
    await changeApplicationStatus(admin, draft.id, "under_review");
    await changeApplicationStatus(admin, draft.id, "approved");
    const project = tables.projects.find((p) => p.application_id === draft.id)!;
    await expect(updateProjectPublication(applicant, project.id as string, { name: "x", slug: "x", is_published: true, is_featured: false })).rejects.toMatchObject({ key: "validation.forbidden" });
    await updateProjectPublication(admin, project.id as string, { name: "Workflow test", slug: "workflow-test", is_published: true, is_featured: true });
    expect(tables.projects.find((p) => p.id === project.id)!.is_published).toBe(true);
    expect(getDemoDb()).toBeDefined();
  });
});

describe("evaluation scoring", () => {
  const criteria = [
    { id: "a", max_points: 20 },
    { id: "b", max_points: 15 },
    { id: "c", max_points: 15 },
  ] as never;
  it("normalises to a 0–100 scale and clamps scores to max points", () => {
    expect(computeTotal(criteria, [{ criterion_id: "a", score: 20 }, { criterion_id: "b", score: 15 }, { criterion_id: "c", score: 15 }])).toBe(100);
    expect(computeTotal(criteria, [{ criterion_id: "a", score: 10 }, { criterion_id: "b", score: 0 }, { criterion_id: "c", score: 0 }])).toBe(20);
    expect(computeTotal(criteria, [{ criterion_id: "a", score: 999 }])).toBe(40);
  });
});
