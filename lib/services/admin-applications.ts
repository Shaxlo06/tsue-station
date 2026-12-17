import "server-only";
import { adminDb } from "@/lib/db";
import { can } from "@/lib/auth/permissions";
import { ServiceError } from "./errors";
import { sanitizeLike } from "./content";
import { listByRole } from "./users";
import { APPLICANT_CATEGORIES, APPLICATION_STATUSES, SUBMISSION_SOURCES } from "@/lib/constants";
import type { Application, ApplicationDocument, Evaluation, EvaluationScore, MentorAssignment, Milestone, Project, SessionUser, StatusHistory } from "@/lib/types";

export async function listApplicationsAdmin(actor: SessionUser, f: { q?: string; status?: string; category?: string; source?: string; page?: number }) {
  if (!can(actor.roles, "applications.view_all")) throw new ServiceError("validation.forbidden", 403);
  const page = Math.max(1, f.page ?? 1);
  const pageSize = 25;
  let q = adminDb().from("applications").select("id,reference_no,project_name,full_name,applicant_category,industry_code,status,submission_source,submitted_at,updated_at,final_score,is_demo", { count: "exact" }).neq("status", "draft");
  if (f.status && (APPLICATION_STATUSES as readonly string[]).includes(f.status)) q = q.eq("status", f.status);
  if (f.category && (APPLICANT_CATEGORIES as readonly string[]).includes(f.category)) q = q.eq("applicant_category", f.category);
  if (f.source && (SUBMISSION_SOURCES as readonly string[]).includes(f.source)) q = q.eq("submission_source", f.source);
  if (f.q) {
    const s = sanitizeLike(f.q);
    q = q.or(`project_name.ilike.%${s}%,reference_no.ilike.%${s}%,full_name.ilike.%${s}%`);
  }
  const { data, count } = await q.order("submitted_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  return { items: (data ?? []) as unknown as Application[], total: count ?? 0, page, pageSize };
}

export async function getApplicationAdmin(actor: SessionUser, id: string) {
  if (!can(actor.roles, "applications.view_all")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data: appRow } = await db.from("applications").select("*").eq("id", id).maybeSingle();
  if (!appRow) throw new ServiceError("validation.invalid", 404);
  const app = appRow as Application;
  const [history, docs, evals] = await Promise.all([
    db.from("project_status_history").select("*").or(`application_id.eq.${app.id}${app.project_id ? `,project_id.eq.${app.project_id}` : ""}`).order("created_at", { ascending: false }),
    db.from("application_documents").select("*").eq("application_id", app.id).order("created_at", { ascending: true }),
    db.from("evaluations").select("*").eq("application_id", app.id).order("created_at", { ascending: true }),
  ]);
  const evaluations = (evals.data ?? []) as Evaluation[];
  const { data: scoreRows } = evaluations.length ? await db.from("evaluation_scores").select("*").in("evaluation_id", evaluations.map((e) => e.id)) : { data: [] };
  let project: Project | null = null;
  let milestones: Milestone[] = [];
  let assignments: (MentorAssignment & { mentorName: string })[] = [];
  if (app.project_id) {
    const [{ data: p }, { data: ms }, { data: as }] = await Promise.all([
      db.from("projects").select("*").eq("id", app.project_id).maybeSingle(),
      db.from("project_milestones").select("*").eq("project_id", app.project_id).order("due_date", { ascending: true }),
      db.from("mentor_assignments").select("*").eq("project_id", app.project_id),
    ]);
    project = p as Project | null;
    milestones = (ms ?? []) as Milestone[];
    const raw = (as ?? []) as MentorAssignment[];
    const { data: mentorRows } = raw.length ? await db.from("mentors").select("id,full_name").in("id", raw.map((a) => a.mentor_id)) : { data: [] };
    assignments = raw.map((a) => ({ ...a, mentorName: ((mentorRows ?? []) as { id: string; full_name: string }[]).find((m) => m.id === a.mentor_id)?.full_name ?? "" }));
  }
  const peopleIds = [...new Set([...evaluations.map((e) => e.expert_id), ...((history.data ?? []) as StatusHistory[]).map((h) => h.changed_by).filter(Boolean) as string[]])];
  const { data: people } = peopleIds.length ? await db.from("profiles").select("id,full_name,email").in("id", peopleIds) : { data: [] };
  const name = Object.fromEntries(((people ?? []) as { id: string; full_name: string | null; email: string }[]).map((p) => [p.id, p.full_name || p.email]));
  const [experts, { data: mentors }] = await Promise.all([listByRole("expert"), db.from("mentors").select("id,full_name").eq("status", "published").order("full_name", { ascending: true })]);
  return {
    app,
    history: (history.data ?? []) as StatusHistory[],
    documents: (docs.data ?? []) as ApplicationDocument[],
    evaluations: evaluations.map((e) => ({ ...e, expertName: name[e.expert_id] ?? "", scores: ((scoreRows ?? []) as EvaluationScore[]).filter((s) => s.evaluation_id === e.id) })),
    project,
    milestones,
    assignments,
    names: name,
    experts: (experts ?? []).filter((x) => x.id !== app.applicant_id),
    mentors: (mentors ?? []) as { id: string; full_name: string }[],
  };
}
