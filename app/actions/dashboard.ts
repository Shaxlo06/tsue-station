"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission, requireUser } from "@/lib/auth/session";
import { runAction, type ActionResult } from "@/lib/actions";
import { deleteDraft, saveDraft, submitApplication, withdrawApplication } from "@/lib/services/applications";
import { confirmDocumentUpload, deleteDocument, requestDocumentUpload } from "@/lib/services/documents";
import { markAllRead } from "@/lib/services/notifications";
import { saveEvaluation, type EvaluationInput } from "@/lib/services/evaluations";
import { addSession, addTask, postMessage, setTaskStatus, updateSession } from "@/lib/services/mentorship";
import { createInvestmentRequest, proposeCollaboration, respondConsent } from "@/lib/services/investors";
import { adminDb, must } from "@/lib/db";
import type { ApplicationDraftInput } from "@/lib/validations/application";
import type { UploadTarget } from "@/lib/storage";
import { createLinkCode } from "@/lib/integrations/telegram";
import { isTelegramEnabled } from "@/lib/env";
import { locales } from "@/lib/i18n/config";
import { APPLICANT_CATEGORIES } from "@/lib/constants";
import { ServiceError } from "@/lib/services/errors";

export async function saveDraftAction(applicationId: string | null, values: ApplicationDraftInput): Promise<ActionResult<{ id: string; reference: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const clean = { ...values } as Record<string, unknown>;
    if (clean.applicant_category === "") delete clean.applicant_category;
    const app = await saveDraft(user, clean as ApplicationDraftInput, applicationId);
    revalidatePath("/[locale]/dashboard", "layout");
    return { id: app.id, reference: app.reference_no };
  }, "apply.draftSaved");
}

export async function submitApplicationAction(applicationId: string): Promise<ActionResult<{ reference: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    const app = await submitApplication(user, applicationId);
    revalidatePath("/[locale]/dashboard", "layout");
    return { reference: app.reference_no };
  }, "apply.submitted");
}

export async function withdrawApplicationAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    await withdrawApplication(await requireUser(), applicationId);
    revalidatePath("/[locale]/dashboard", "layout");
  });
}

export async function deleteDraftAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    await deleteDraft(await requireUser(), applicationId);
    revalidatePath("/[locale]/dashboard", "layout");
  });
}

export async function requestUploadAction(input: { applicationId: string; kind: string; fileName: string; mime: string; size: number }): Promise<ActionResult<UploadTarget>> {
  return runAction(async () => requestDocumentUpload(await requireUser(), input));
}

export async function confirmUploadAction(input: { applicationId: string; kind: string; fileName: string; mime: string; path: string }): Promise<ActionResult<{ id: string; file_name: string; kind: string; size_bytes: number }>> {
  return runAction(async () => {
    const doc = await confirmDocumentUpload(await requireUser(), input);
    return { id: doc.id, file_name: doc.file_name, kind: doc.kind, size_bytes: doc.size_bytes };
  });
}

export async function deleteDocumentAction(documentId: string): Promise<ActionResult> {
  return runAction(async () => deleteDocument(await requireUser(), documentId));
}

export async function markAllReadAction(): Promise<ActionResult> {
  return runAction(async () => {
    await markAllRead((await requireUser()).id);
    revalidatePath("/[locale]/dashboard", "layout");
  });
}

const profileSchema = z.object({
  full_name: z.string().trim().min(3, "validation.required").max(200),
  phone: z.string().trim().max(40).regex(/^$|^\+?[0-9\s()-]{7,20}$/, "validation.phone"),
  applicant_category: z.enum(APPLICANT_CATEGORIES).or(z.literal("")),
  organization_name: z.string().trim().max(300),
  faculty: z.string().trim().max(300),
  department: z.string().trim().max(300),
  position: z.string().trim().max(300),
  locale: z.enum(locales),
});

export async function updateProfileAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser();
    const v = profileSchema.parse(Object.fromEntries(form));
    // Only whitelisted, non-privileged columns. Roles are never editable here.
    const values = { ...v, applicant_category: v.applicant_category || null };
    const saved = await adminDb().from("profiles").update(values).eq("id", user.id);
    // Until migration 20261231000003 is applied the column accepts uz, en and ru only: keep the rest of the profile.
    if (saved.error?.code === "23514") {
      must(await adminDb().from("profiles").update({ ...values, locale: undefined }).eq("id", user.id), "profile");
    } else must(saved, "profile");
    revalidatePath("/[locale]/dashboard", "layout");
  }, "dashboard.profileSaved");
}

export async function createTelegramLinkCodeAction(): Promise<ActionResult<{ code: string }>> {
  return runAction(async () => {
    const user = await requireUser();
    if (!isTelegramEnabled()) throw new ServiceError("dashboard.telegramSoon");
    return { code: await createLinkCode(user.id) };
  });
}

// ---------------------------------------------------------------- expert
export async function saveEvaluationAction(evaluationId: string, input: EvaluationInput, submit: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requirePermission("evaluations.submit");
    await saveEvaluation(user, evaluationId, input, submit);
    revalidatePath("/[locale]/dashboard/evaluations", "layout");
  }, submit ? "dashboard.submitEvaluation" : "apply.draftSaved");
}

// ---------------------------------------------------------------- mentorship
export async function addSessionAction(assignmentId: string, input: { scheduled_at: string; topic: string; duration_min?: number }): Promise<ActionResult> {
  return runAction(async () => {
    await addSession(await requireUser(), assignmentId, input);
    revalidatePath("/[locale]/dashboard/mentorship", "page");
  });
}
export async function updateSessionAction(sessionId: string, patch: { status?: "planned" | "completed" | "cancelled"; notes?: string }): Promise<ActionResult> {
  return runAction(async () => {
    await updateSession(await requireUser(), sessionId, patch);
    revalidatePath("/[locale]/dashboard/mentorship", "page");
  });
}
export async function addTaskAction(assignmentId: string, input: { title: string; due_date?: string }): Promise<ActionResult> {
  return runAction(async () => {
    await addTask(await requireUser(), assignmentId, input);
    revalidatePath("/[locale]/dashboard/mentorship", "page");
  });
}
export async function setTaskStatusAction(taskId: string, status: "open" | "done"): Promise<ActionResult> {
  return runAction(async () => {
    await setTaskStatus(await requireUser(), taskId, status);
    revalidatePath("/[locale]/dashboard/mentorship", "page");
  });
}
export async function postMessageAction(assignmentId: string, body: string): Promise<ActionResult> {
  return runAction(async () => {
    await postMessage(await requireUser(), assignmentId, body);
    revalidatePath("/[locale]/dashboard/mentorship", "page");
  });
}

// ---------------------------------------------------------------- investors / partners
export async function investmentRequestAction(input: { projectId: string; type: "introduction" | "meeting" | "investment_interest"; message?: string }): Promise<ActionResult> {
  return runAction(async () => {
    await createInvestmentRequest(await requireUser(), input);
    revalidatePath("/[locale]/dashboard/investor", "page");
  }, "admin.saved");
}
export async function consentAction(requestId: string, consent: boolean): Promise<ActionResult> {
  return runAction(async () => {
    await respondConsent(await requireUser(), requestId, consent);
    revalidatePath("/[locale]/dashboard/projects", "layout");
  }, "admin.saved");
}
export async function proposalAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    await proposeCollaboration(await requireUser(), { title: String(form.get("title") ?? ""), type: String(form.get("type") ?? "") as "pilot", description: String(form.get("description") ?? "") });
    revalidatePath("/[locale]/dashboard/partner", "page");
  }, "admin.saved");
}
