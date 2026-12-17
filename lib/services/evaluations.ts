import "server-only";
import { z } from "zod";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import type { Application, Evaluation, EvaluationCriterion, EvaluationScore, SessionUser } from "@/lib/types";
import { can } from "@/lib/auth/permissions";

export async function activeCriteria() {
  const { data } = await adminDb().from("evaluation_criteria").select("*").eq("is_active", true).order("sort_order", { ascending: true });
  return (data ?? []) as EvaluationCriterion[];
}

/** Normalised 0–100 score: sum(score) / sum(max_points of scored criteria) * 100. */
export function computeTotal(criteria: EvaluationCriterion[], scores: { criterion_id: string; score: number }[]) {
  const max = criteria.reduce((s, c) => s + c.max_points, 0);
  if (!max) return 0;
  const sum = criteria.reduce((s, c) => s + Math.min(c.max_points, Math.max(0, scores.find((x) => x.criterion_id === c.id)?.score ?? 0)), 0);
  return Math.round((sum / max) * 10000) / 100;
}

export async function listAssignments(expert: SessionUser) {
  if (!can(expert.roles, "evaluations.submit")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data } = await db.from("evaluations").select("*").eq("expert_id", expert.id).order("created_at", { ascending: false });
  const evals = (data ?? []) as Evaluation[];
  const ids = evals.map((e) => e.application_id);
  const { data: apps } = ids.length ? await db.from("applications").select("id,reference_no,project_name,applicant_category,industry_code,status").in("id", ids) : { data: [] };
  const byId = Object.fromEntries(((apps ?? []) as Application[]).map((a) => [a.id, a]));
  return evals.map((e) => ({ ...e, application: byId[e.application_id] as Application | undefined }));
}

async function ownEvaluation(expert: SessionUser, evaluationId: string) {
  if (!can(expert.roles, "evaluations.submit")) throw new ServiceError("validation.forbidden", 403);
  const { data } = await adminDb().from("evaluations").select("*").eq("id", evaluationId).eq("expert_id", expert.id).maybeSingle();
  if (!data) throw new ServiceError("validation.forbidden", 404);
  return data as Evaluation;
}

/** Expert view of an assigned application: confidential fields needed for evaluation, no applicant contacts. */
export async function getEvaluationWorkspace(expert: SessionUser, evaluationId: string) {
  const evaluation = await ownEvaluation(expert, evaluationId);
  const db = adminDb();
  const [{ data: app }, { data: scores }, criteria, { data: docs }] = await Promise.all([
    db.from("applications").select("*").eq("id", evaluation.application_id).single(),
    db.from("evaluation_scores").select("*").eq("evaluation_id", evaluation.id),
    activeCriteria(),
    db.from("application_documents").select("id,kind,file_name,mime_type,size_bytes").eq("application_id", evaluation.application_id),
  ]);
  const a = app as Application;
  const redacted = { ...a, phone: null, email: null };
  return { evaluation, application: redacted, scores: (scores ?? []) as EvaluationScore[], criteria, documents: evaluation.conflict_of_interest ? [] : ((docs ?? []) as { id: string; kind: string; file_name: string }[]) };
}

export const evaluationInputSchema = z.object({
  conflict_of_interest: z.boolean(),
  conflict_note: z.string().trim().max(2000).optional(),
  recommendation: z.enum(["approve", "revise", "reject"]).optional(),
  comment: z.string().trim().max(5000).optional(),
  scores: z.array(z.object({ criterion_id: z.string().uuid(), score: z.number().min(0).max(100), comment: z.string().max(1000).optional() })).max(50),
});
export type EvaluationInput = z.infer<typeof evaluationInputSchema>;

export async function saveEvaluation(expert: SessionUser, evaluationId: string, raw: EvaluationInput, submit: boolean) {
  const input = evaluationInputSchema.parse(raw);
  const evaluation = await ownEvaluation(expert, evaluationId);
  if (evaluation.status === "submitted") throw new ServiceError("dashboard.evaluationLocked", 409);
  const criteria = await activeCriteria();
  for (const s of input.scores) {
    const c = criteria.find((x) => x.id === s.criterion_id);
    if (!c || s.score > c.max_points) throw new ServiceError("validation.invalid");
  }
  if (submit && !input.conflict_of_interest) {
    if (criteria.some((c) => !input.scores.find((s) => s.criterion_id === c.id))) throw new ServiceError("validation.required");
    if (!input.recommendation) throw new ServiceError("validation.required");
  }
  if (submit && input.conflict_of_interest && !input.conflict_note) throw new ServiceError("validation.required");
  const db = adminDb();
  if (!input.conflict_of_interest) {
    for (const s of input.scores) {
      must(await db.from("evaluation_scores").upsert({ evaluation_id: evaluation.id, criterion_id: s.criterion_id, score: s.score, comment: s.comment ?? null }, { onConflict: "evaluation_id,criterion_id" }), "score upsert");
    }
  }
  const total = input.conflict_of_interest ? null : computeTotal(criteria, input.scores);
  must(
    await db
      .from("evaluations")
      .update({
        conflict_of_interest: input.conflict_of_interest,
        conflict_note: input.conflict_note ?? null,
        recommendation: input.conflict_of_interest ? null : (input.recommendation ?? null),
        comment: input.comment ?? null,
        total_score: total,
        status: submit ? "submitted" : "draft",
        submitted_at: submit ? new Date().toISOString() : null,
      })
      .eq("id", evaluation.id)
      .eq("expert_id", expert.id),
    "evaluation update",
  );
  if (submit) {
    await recomputeFinalScore(evaluation.application_id);
    await audit(expert.id, input.conflict_of_interest ? "evaluation.conflict_declared" : "evaluation.submitted", "evaluations", evaluation.id, { total });
  }
}

/** Final score = average of submitted evaluations without a declared conflict. */
export async function recomputeFinalScore(applicationId: string) {
  const db = adminDb();
  const { data } = await db.from("evaluations").select("total_score,status,conflict_of_interest").eq("application_id", applicationId).eq("status", "submitted");
  const valid = ((data ?? []) as Evaluation[]).filter((e) => !e.conflict_of_interest && e.total_score !== null);
  const avg = valid.length ? Math.round((valid.reduce((s, e) => s + Number(e.total_score), 0) / valid.length) * 100) / 100 : null;
  await db.from("applications").update({ final_score: avg }).eq("id", applicationId);
  return avg;
}

export async function saveCriterion(actor: SessionUser, input: { id?: string; code: string; name: Record<string, string>; max_points: number; sort_order: number; is_active: boolean }) {
  if (!can(actor.roles, "evaluations.manage")) throw new ServiceError("validation.forbidden", 403);
  const parsed = z
    .object({ id: z.string().uuid().optional(), code: z.string().regex(/^[a-z0-9_]{2,40}$/), name: z.record(z.string(), z.string().max(200)), max_points: z.number().int().min(1).max(100), sort_order: z.number().int().min(0).max(1000), is_active: z.boolean() })
    .parse(input);
  const db = adminDb();
  if (parsed.id) must(await db.from("evaluation_criteria").update(parsed).eq("id", parsed.id), "criterion update");
  else must(await db.from("evaluation_criteria").insert(parsed), "criterion insert");
  await audit(actor.id, "evaluation.criteria_changed", "evaluation_criteria", parsed.id ?? parsed.code);
}
