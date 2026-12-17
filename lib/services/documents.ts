import "server-only";
import { randomUUID } from "node:crypto";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { ALLOWED_UPLOAD_TYPES, DOCUMENT_KINDS, IMAGE_TYPES, type DocumentKind } from "@/lib/constants";
import { maxUploadMb } from "@/lib/env";
import { effectiveMaxUploadMb } from "./upload-limits";
import { createUploadTarget, PRIVATE_BUCKET, removeObject, signedDownloadUrl, statObject } from "@/lib/storage";
import type { Application, ApplicationDocument, SessionUser } from "@/lib/types";
import { can } from "@/lib/auth/permissions";
import { audit } from "./audit";

const EDITABLE = ["draft", "revision_requested"];

export function validateFileMeta(input: { fileName: string; mime: string; size: number; kind: string }, maxMb = maxUploadMb()) {
  if (!DOCUMENT_KINDS.includes(input.kind as DocumentKind)) throw new ServiceError("validation.invalid");
  const exts = ALLOWED_UPLOAD_TYPES[input.mime];
  const lower = input.fileName.toLowerCase();
  if (!exts || !exts.some((e) => lower.endsWith(e))) throw new ServiceError("validation.fileType");
  if ((input.kind === "logo" || input.kind === "prototype_image") && !IMAGE_TYPES.includes(input.mime)) throw new ServiceError("validation.fileType");
  if (input.size <= 0 || input.size > maxMb * 1024 * 1024) throw new ServiceError("validation.fileSize");
}

function safeName(name: string) {
  const ext = name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  return `${randomUUID()}${ext}`;
}

async function ownEditableApplication(actor: SessionUser, applicationId: string) {
  const { data } = await adminDb().from("applications").select("id,applicant_id,status").eq("id", applicationId).maybeSingle();
  const app = data as Application | null;
  if (!app || app.applicant_id !== actor.id) throw new ServiceError("validation.forbidden", 403);
  if (!EDITABLE.includes(app.status)) throw new ServiceError("apply.readOnly", 409);
  return app;
}

/** Step 1 of an upload: authorize + validate metadata, then issue a short-lived signed upload target. */
export async function requestDocumentUpload(actor: SessionUser, input: { applicationId: string; kind: string; fileName: string; mime: string; size: number }) {
  await ownEditableApplication(actor, input.applicationId);
  validateFileMeta(input, await effectiveMaxUploadMb());
  const objectPath = `${actor.id}/${input.applicationId}/${safeName(input.fileName)}`;
  return createUploadTarget(PRIVATE_BUCKET, objectPath);
}

/** Step 2: verify the object really exists within limits, then register it. */
export async function confirmDocumentUpload(actor: SessionUser, input: { applicationId: string; kind: string; fileName: string; mime: string; path: string }) {
  await ownEditableApplication(actor, input.applicationId);
  if (!input.path.startsWith(`${actor.id}/${input.applicationId}/`)) throw new ServiceError("validation.forbidden", 403);
  const stat = await statObject(PRIVATE_BUCKET, input.path);
  if (!stat) throw new ServiceError("validation.generic");
  try {
    validateFileMeta({ fileName: input.fileName, mime: input.mime, size: stat.size || 1, kind: input.kind }, await effectiveMaxUploadMb());
  } catch (e) {
    await removeObject(PRIVATE_BUCKET, input.path);
    throw e;
  }
  const res = await adminDb()
    .from("application_documents")
    .insert({ application_id: input.applicationId, kind: input.kind, storage_path: input.path, file_name: input.fileName.slice(0, 200), mime_type: input.mime, size_bytes: stat.size || 1, uploaded_by: actor.id })
    .select("*")
    .single();
  return must<ApplicationDocument>(res, "register document");
}

export async function deleteDocument(actor: SessionUser, documentId: string) {
  const { data } = await adminDb().from("application_documents").select("*").eq("id", documentId).maybeSingle();
  const doc = data as ApplicationDocument | null;
  if (!doc) throw new ServiceError("validation.invalid", 404);
  await ownEditableApplication(actor, doc.application_id);
  await removeObject(PRIVATE_BUCKET, doc.storage_path);
  await adminDb().from("application_documents").delete().eq("id", doc.id);
}

/** Authorized download: owner, staff, or an assigned expert without conflict of interest. */
export async function getDocumentDownloadUrl(actor: SessionUser, documentId: string) {
  const db = adminDb();
  const { data } = await db.from("application_documents").select("*").eq("id", documentId).maybeSingle();
  const doc = data as ApplicationDocument | null;
  if (!doc) throw new ServiceError("validation.invalid", 404);
  const { data: app } = await db.from("applications").select("id,applicant_id").eq("id", doc.application_id).maybeSingle();
  let allowed = (app as Application | null)?.applicant_id === actor.id || can(actor.roles, "applications.view_all");
  if (!allowed && can(actor.roles, "evaluations.submit")) {
    const { data: ev } = await db.from("evaluations").select("id,conflict_of_interest").eq("application_id", doc.application_id).eq("expert_id", actor.id).maybeSingle();
    allowed = Boolean(ev) && !(ev as { conflict_of_interest: boolean }).conflict_of_interest;
  }
  if (!allowed) throw new ServiceError("validation.forbidden", 403);
  if ((app as Application | null)?.applicant_id !== actor.id) await audit(actor.id, "document.downloaded", "application_documents", doc.id);
  return signedDownloadUrl(PRIVATE_BUCKET, doc.storage_path, 300);
}

export async function listDocumentsForApplicant(actorId: string) {
  const db = adminDb();
  const { data: apps } = await db.from("applications").select("id,project_name,reference_no").eq("applicant_id", actorId);
  const ids = ((apps ?? []) as Application[]).map((a) => a.id);
  if (!ids.length) return [];
  const { data } = await db.from("application_documents").select("*").in("application_id", ids).order("created_at", { ascending: false });
  const byId = Object.fromEntries(((apps ?? []) as Application[]).map((a) => [a.id, a]));
  return ((data ?? []) as ApplicationDocument[]).map((d) => ({ ...d, application: byId[d.application_id] }));
}
