import "server-only";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import type { ApplicationStatus, ProjectStage } from "@/lib/constants";
import { PROJECT_STAGES } from "@/lib/constants";
import type { Application, Project } from "@/lib/types";
import type { SessionUser } from "@/lib/types";
import { can } from "@/lib/auth/permissions";

/** Allowed transitions for staff (applicant transitions live in services/applications.ts). */
export const STAFF_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  draft: [],
  submitted: ["under_review", "revision_requested", "rejected"],
  under_review: ["expert_evaluation", "revision_requested", "approved", "rejected"],
  revision_requested: ["under_review", "rejected"],
  expert_evaluation: ["under_review", "revision_requested", "approved", "rejected"],
  approved: [],
  rejected: ["under_review"],
  withdrawn: [],
};

export function canTransition(from: ApplicationStatus, to: ApplicationStatus) {
  return STAFF_TRANSITIONS[from]?.includes(to) ?? false;
}

function assertStaff(actor: SessionUser) {
  if (!can(actor.roles, "applications.review")) throw new ServiceError("validation.forbidden", 403);
}

/** Atomic status change (DB function): status + history + notification + outbox + project on approval. */
export async function changeApplicationStatus(actor: SessionUser, applicationId: string, to: ApplicationStatus, comment?: string | null) {
  assertStaff(actor);
  const { data } = await adminDb().from("applications").select("id,status").eq("id", applicationId).maybeSingle();
  if (!data) throw new ServiceError("validation.invalid", 404);
  const from = (data as Application).status;
  if (!canTransition(from, to)) throw new ServiceError("validation.invalid", 409);
  if (to === "revision_requested" && !comment?.trim()) throw new ServiceError("validation.required", 400);
  const { data: result, error } = await adminDb().rpc("change_application_status", { p_application_id: applicationId, p_to: to, p_actor: actor.id, p_comment: comment?.trim() || null });
  if (error) {
    console.error("[workflow] status change failed", error.message);
    throw new ServiceError("validation.generic", 500);
  }
  return result as { project_id: string | null };
}

export async function changeProjectStage(actor: SessionUser, projectId: string, to: ProjectStage, comment?: string | null) {
  if (!can(actor.roles, "projects.manage")) throw new ServiceError("validation.forbidden", 403);
  if (!PROJECT_STAGES.includes(to)) throw new ServiceError("validation.invalid");
  const { error } = await adminDb().rpc("change_project_stage", { p_project_id: projectId, p_to: to, p_actor: actor.id, p_comment: comment?.trim() || null });
  if (error) throw new ServiceError(error.message === "status_unchanged" ? "validation.invalid" : "validation.generic", 400);
}

export interface PublicProjectFields {
  name: string;
  slug: string;
  tagline?: string | null;
  description?: string | null;
  problem?: string | null;
  solution?: string | null;
  technology_direction?: string | null;
  website?: string | null;
  logo_url?: string | null;
  cover_url?: string | null;
  achievements?: string[];
  public_team?: { name: string; role?: string }[];
  is_published: boolean;
  is_featured: boolean;
}

/** Explicit publication control. Confidential application data is never copied automatically. */
export async function updateProjectPublication(actor: SessionUser, projectId: string, fields: PublicProjectFields) {
  if (!can(actor.roles, "projects.publish")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data: current } = await db.from("projects").select("*").eq("id", projectId).maybeSingle();
  if (!current) throw new ServiceError("validation.invalid", 404);
  const wasPublished = (current as Project).is_published;
  const res = await db
    .from("projects")
    .update({
      ...fields,
      published_at: fields.is_published ? ((current as Project).published_at ?? new Date().toISOString()) : (current as Project).published_at,
      is_featured: fields.is_published && fields.is_featured,
    })
    .eq("id", projectId)
    .select("*")
    .single();
  const project = must<Project>(res, "update publication");
  await audit(actor.id, wasPublished === fields.is_published ? "project.public_fields_updated" : fields.is_published ? "project.published" : "project.unpublished", "projects", projectId);
  return project;
}

export async function addMilestone(actor: SessionUser, projectId: string, input: { title: string; description?: string; due_date?: string | null }) {
  if (!can(actor.roles, "projects.manage")) throw new ServiceError("validation.forbidden", 403);
  must(await adminDb().from("project_milestones").insert({ project_id: projectId, title: input.title, description: input.description ?? null, due_date: input.due_date || null, status: "planned", completed_at: null }), "milestone");
}

export async function updateMilestoneStatus(actor: SessionUser, milestoneId: string, status: "planned" | "in_progress" | "done") {
  if (!can(actor.roles, "projects.manage")) throw new ServiceError("validation.forbidden", 403);
  must(await adminDb().from("project_milestones").update({ status, completed_at: status === "done" ? new Date().toISOString() : null }).eq("id", milestoneId), "milestone status");
}

export async function assignExpert(actor: SessionUser, applicationId: string, expertProfileId: string) {
  if (!can(actor.roles, "applications.assign")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data: roles } = await db.from("user_roles").select("role_code").eq("profile_id", expertProfileId).eq("role_code", "expert");
  if (!roles?.length) throw new ServiceError("validation.invalid");
  const { data: app } = await db.from("applications").select("id,applicant_id,project_name").eq("id", applicationId).maybeSingle();
  if (!app) throw new ServiceError("validation.invalid", 404);
  if ((app as Application).applicant_id === expertProfileId) throw new ServiceError("validation.forbidden"); // self-evaluation
  const res = await db.from("evaluations").insert({ application_id: applicationId, expert_id: expertProfileId, status: "assigned", conflict_of_interest: false, conflict_note: null, recommendation: null, comment: null, total_score: null, submitted_at: null, assigned_by: actor.id, feedback_visible: false });
  if (res.error?.code === "23505") throw new ServiceError("validation.invalid", 409);
  must(res, "assign expert");
  await db.rpc("enqueue_notification", { p_profile: expertProfileId, p_type: "expert_assigned", p_data: { project: (app as Application).project_name ?? "" }, p_link: "/dashboard/evaluations" });
  await audit(actor.id, "evaluation.expert_assigned", "applications", applicationId, { expert: expertProfileId });
}

export async function setFeedbackVisibility(actor: SessionUser, evaluationId: string, visible: boolean) {
  if (!can(actor.roles, "evaluations.manage")) throw new ServiceError("validation.forbidden", 403);
  must(await adminDb().from("evaluations").update({ feedback_visible: visible }).eq("id", evaluationId).eq("status", "submitted"), "feedback visibility");
  await audit(actor.id, visible ? "evaluation.feedback_shared" : "evaluation.feedback_hidden", "evaluations", evaluationId);
}

export async function assignMentor(actor: SessionUser, projectId: string, mentorId: string) {
  if (!can(actor.roles, "mentorship.manage")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const res = await db.from("mentor_assignments").insert({ mentor_id: mentorId, project_id: projectId, assigned_by: actor.id, status: "active" });
  if (res.error?.code === "23505") throw new ServiceError("validation.invalid", 409);
  must(res, "assign mentor");
  const [{ data: project }, { data: mentor }] = await Promise.all([
    db.from("projects").select("id,name,owner_id,application_id").eq("id", projectId).maybeSingle(),
    db.from("mentors").select("id,profile_id,full_name").eq("id", mentorId).maybeSingle(),
  ]);
  const p = project as Project | null;
  if (p?.owner_id) await db.rpc("enqueue_notification", { p_profile: p.owner_id, p_type: "mentor_assigned", p_data: { project: p.name }, p_link: "/dashboard/mentorship" });
  const mentorProfile = (mentor as { profile_id: string | null } | null)?.profile_id;
  if (mentorProfile) await db.rpc("enqueue_notification", { p_profile: mentorProfile, p_type: "mentor_assigned", p_data: { project: p?.name ?? "" }, p_link: "/dashboard/mentorship" });
  await audit(actor.id, "mentorship.assigned", "projects", projectId, { mentor: mentorId });
}
