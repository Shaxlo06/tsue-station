import "server-only";
import { randomBytes } from "node:crypto";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import { applicationDraftSchema, applicationSubmitSchema, fromApplicationRow, toApplicationColumns, type ApplicationDraftInput, type ApplicationSubmitInput } from "@/lib/validations/application";
import type { Application, ApplicationDocument, StatusHistory, Evaluation } from "@/lib/types";
import type { SubmissionSource } from "@/lib/constants";

/**
 * Application submission service — the ONE place where applications are created, validated and
 * submitted. The web form (server actions) and the future Telegram integration endpoint both call
 * these functions, so validation and business rules are identical across channels.
 */

const EDITABLE = ["draft", "revision_requested"];
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateReference(date = new Date()) {
  const bytes = randomBytes(6);
  const code = Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("");
  return `TS-${date.getFullYear()}-${code}`;
}

export interface Actor {
  id: string;
}

export async function getOwnApplication(actor: Actor, id: string): Promise<Application> {
  const { data } = await adminDb().from("applications").select("*").eq("id", id).eq("applicant_id", actor.id).maybeSingle();
  if (!data) throw new ServiceError("validation.forbidden", 404);
  return data as Application;
}

export async function listOwnApplications(actorId: string) {
  const { data } = await adminDb().from("applications").select("*").eq("applicant_id", actorId).order("updated_at", { ascending: false });
  return (data ?? []) as Application[];
}

async function insertWithUniqueReference(row: Record<string, unknown>): Promise<Application> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await adminDb().from("applications").insert({ ...row, reference_no: generateReference() }).select("*").single();
    if (!res.error) return res.data as Application;
    if (res.error.code !== "23505" || !String(res.error.message).includes("reference")) return must<Application>(res, "insert application");
  }
  throw new ServiceError("validation.generic", 500);
}

/** Create or update a draft owned by the actor. */
export async function saveDraft(actor: Actor, input: ApplicationDraftInput, applicationId?: string | null): Promise<Application> {
  const parsed = applicationDraftSchema.parse(input);
  const cols = toApplicationColumns(parsed);
  // Only write columns the client actually sent (partial drafts must not wipe other steps).
  const patch: Record<string, unknown> = {};
  for (const key of Object.keys(cols)) {
    const sourceKey = key === "category_details" ? "details" : key;
    if (sourceKey in (input as Record<string, unknown>)) patch[key] = cols[key];
  }
  if (parsed.current_step) patch.current_step = parsed.current_step;
  if (parsed.consent !== undefined) patch.consent_accepted_at = parsed.consent ? new Date().toISOString() : null;

  if (applicationId) {
    const existing = await getOwnApplication(actor, applicationId);
    if (!EDITABLE.includes(existing.status)) throw new ServiceError("apply.readOnly", 409);
    const res = await adminDb().from("applications").update(patch).eq("id", applicationId).eq("applicant_id", actor.id).select("*").single();
    return must<Application>(res, "update draft");
  }
  const created = await insertWithUniqueReference({
    ...patch,
    applicant_id: actor.id,
    status: "draft",
    submission_source: "web",
    current_step: parsed.current_step ?? 1,
    team_members: patch.team_members ?? [],
    category_details: patch.category_details ?? {},
    is_demo: false,
  });
  await audit(actor.id, "application.draft_created", "applications", created.id);
  return created;
}

/** Validate the full application and move it to `submitted` (also used for corrected resubmissions). */
export async function submitApplication(actor: Actor, applicationId: string): Promise<Application> {
  const app = await getOwnApplication(actor, applicationId);
  if (!EDITABLE.includes(app.status)) throw new ServiceError("apply.readOnly", 409);
  const values = fromApplicationRow(app as unknown as Record<string, unknown>);
  const result = applicationSubmitSchema.safeParse(values);
  if (!result.success) throw result.error;
  await adminDb().from("applications").update({ current_step: 6 }).eq("id", app.id);
  const { error } = await adminDb().rpc("change_application_status", { p_application_id: app.id, p_to: "submitted", p_actor: actor.id, p_comment: null });
  if (error) throw new ServiceError("validation.generic", 500);
  await adminDb().rpc("enqueue_notification", {
    p_profile: actor.id,
    p_type: "submitted",
    p_data: { project: app.project_name ?? app.reference_no, ref: app.reference_no },
    p_link: `/dashboard/projects/${app.id}`,
  });
  return getOwnApplication(actor, app.id);
}

export async function withdrawApplication(actor: Actor, applicationId: string) {
  const app = await getOwnApplication(actor, applicationId);
  if (["approved", "rejected", "withdrawn"].includes(app.status)) throw new ServiceError("validation.forbidden", 409);
  const { error } = await adminDb().rpc("change_application_status", { p_application_id: app.id, p_to: "withdrawn", p_actor: actor.id, p_comment: null });
  if (error) throw new ServiceError("validation.generic", 500);
}

export async function deleteDraft(actor: Actor, applicationId: string) {
  const app = await getOwnApplication(actor, applicationId);
  if (app.status !== "draft") throw new ServiceError("validation.forbidden", 409);
  await adminDb().from("applications").delete().eq("id", app.id).eq("applicant_id", actor.id);
}

/** Applicant-visible detail: history, documents, and ONLY feedback that staff marked visible. */
export async function getApplicationForApplicant(actor: Actor, applicationId: string) {
  const app = await getOwnApplication(actor, applicationId);
  const db = adminDb();
  const [history, docs, evals] = await Promise.all([
    db.from("project_status_history").select("*").eq("application_id", app.id).order("created_at", { ascending: true }),
    db.from("application_documents").select("*").eq("application_id", app.id).order("created_at", { ascending: true }),
    db.from("evaluations").select("*").eq("application_id", app.id).eq("status", "submitted").eq("feedback_visible", true),
  ]);
  // Expert identities and numeric breakdowns stay internal; only comment + recommendation are shown.
  const feedback = ((evals.data ?? []) as Evaluation[]).map((e) => ({ id: e.id, comment: e.comment, recommendation: e.recommendation, submitted_at: e.submitted_at }));
  return { app, history: (history.data ?? []) as StatusHistory[], documents: (docs.data ?? []) as ApplicationDocument[], feedback };
}

// ------------------------------------------------------------------ integration channel (Phase 2)

export interface IntegrationSubmission {
  source: Exclude<SubmissionSource, "web">;
  externalSubmissionId: string;
  externalAccountId: string; // external_accounts.id (verified link)
  profileId: string;
  values: ApplicationSubmitInput;
}

/**
 * Idempotent creation of a fully submitted application from an external channel.
 * Returns the existing application when the same external submission id is replayed.
 */
export async function createApplicationFromIntegration(input: IntegrationSubmission): Promise<{ application: Application; duplicate: boolean }> {
  const db = adminDb();
  const { data: existing } = await db.from("applications").select("*").eq("submission_source", input.source).eq("external_submission_id", input.externalSubmissionId).maybeSingle();
  if (existing) return { application: existing as Application, duplicate: true };

  const parsed = applicationSubmitSchema.parse(input.values);
  const created = await insertWithUniqueReference({
    ...toApplicationColumns(parsed),
    applicant_id: input.profileId,
    status: "draft",
    current_step: 6,
    consent_accepted_at: new Date().toISOString(),
    submission_source: input.source,
    external_submission_id: input.externalSubmissionId,
    external_account_id: input.externalAccountId,
    integration_status: "received",
    is_demo: false,
  });
  const { error } = await db.rpc("change_application_status", { p_application_id: created.id, p_to: "submitted", p_actor: input.profileId, p_comment: `source:${input.source}` });
  if (error) throw new ServiceError("validation.generic", 500);
  await audit(input.profileId, "application.integration_submitted", "applications", created.id, { source: input.source });
  const { data } = await db.from("applications").select("*").eq("id", created.id).single();
  return { application: data as Application, duplicate: false };
}
