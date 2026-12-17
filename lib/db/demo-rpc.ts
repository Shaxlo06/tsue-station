import type { MemoryDb, Row, RpcFn } from "./memory";
import { randomUUID } from "node:crypto";
import { slugify } from "@/lib/utils";

/**
 * TypeScript mirrors of the SQL functions in supabase/migrations/*_workflow.sql, used only by the
 * local demo store. Keep behaviour identical to the SQL versions (tests/db covers the SQL ones).
 */
function now() {
  return new Date().toISOString();
}

function insert(db: MemoryDb, table: string, row: Row): Row {
  const full = { id: randomUUID(), created_at: now(), updated_at: now(), ...row };
  db.table(table).push(full);
  return full;
}

export function enqueueNotification(db: MemoryDb, profileId: string, type: string, data: Record<string, unknown>, link: string | null) {
  const n = insert(db, "notifications", { profile_id: profileId, type, data, link, title: null, body: null, read_at: null });
  const ext = db.table("external_accounts").find((e) => e.profile_id === profileId && e.provider === "telegram" && e.verified_at && e.provider_chat_id);
  let queued = false;
  if (ext) {
    insert(db, "notification_outbox", {
      notification_id: n.id,
      profile_id: profileId,
      channel: "telegram",
      payload: { type, data, link, chat_id: ext.provider_chat_id },
      status: "pending",
      attempts: 0,
      last_error: null,
      next_attempt_at: now(),
      sent_at: null,
    });
    queued = true;
  }
  return { id: n.id as string, queued };
}

class RpcError extends Error {
  constructor(message: string, public code = "P0001") {
    super(message);
  }
}

const changeApplicationStatus: RpcFn = (db, args) => {
  const { p_application_id, p_to, p_actor, p_comment } = args as { p_application_id: string; p_to: string; p_actor: string | null; p_comment?: string | null };
  const app = db.table("applications").find((a) => a.id === p_application_id);
  if (!app) throw new RpcError("application_not_found", "P0002");
  if (app.status === p_to) throw new RpcError("status_unchanged");
  const from = app.status as string;
  app.status = p_to;
  app.updated_at = now();
  if (p_to === "revision_requested") app.revision_comment = p_comment ?? null;
  if (p_to === "submitted") app.submitted_at = now();

  let projectId = (app.project_id as string | null) ?? null;
  let created: string | null = null;
  if (p_to === "approved" && !projectId) {
    const slug = `${slugify(String(app.project_name ?? "project"))}-${String(app.id).replace(/-/g, "").slice(0, 6)}`;
    const project = insert(db, "projects", {
      slug,
      application_id: app.id,
      owner_id: app.applicant_id,
      name: app.project_name ?? app.reference_no,
      tagline: null,
      description: null,
      problem: null,
      solution: null,
      industry_code: app.industry_code ?? null,
      applicant_category: app.applicant_category ?? null,
      stage: app.current_stage || "idea",
      program_id: app.program_id ?? null,
      technology_direction: null,
      logo_url: null,
      cover_url: null,
      achievements: [],
      public_team: [],
      media_urls: [],
      website: null,
      year: new Date().getFullYear(),
      is_published: false,
      is_featured: false,
      published_at: null,
      is_demo: Boolean(app.is_demo),
    });
    projectId = project.id as string;
    created = projectId;
    app.project_id = projectId;
    for (const m of (app.team_members as { name?: string; role?: string; experience?: string }[]) ?? []) {
      if (m?.name) insert(db, "project_members", { project_id: projectId, profile_id: null, full_name: m.name, role: m.role ?? null, experience: m.experience ?? null, is_public: false });
    }
  }

  const notification = enqueueNotification(
    db,
    String(app.applicant_id),
    "status_changed",
    { project: String(app.project_name ?? app.reference_no), status: p_to, reference: String(app.reference_no), comment: p_comment ?? null },
    `/dashboard/projects/${app.id}`,
  );
  insert(db, "project_status_history", {
    application_id: app.id,
    project_id: projectId,
    kind: "application_status",
    from_value: from,
    to_value: p_to,
    changed_by: p_actor,
    comment: p_comment ?? null,
    notification_status: notification.queued ? "queued" : "sent",
  });
  insert(db, "audit_logs", { actor_id: p_actor, action: "application.status_changed", entity: "applications", entity_id: app.id, meta: { from, to: p_to } });
  return { application_id: app.id, from, to: p_to, project_id: projectId, created_project_id: created };
};

const changeProjectStage: RpcFn = (db, args) => {
  const { p_project_id, p_to, p_actor, p_comment } = args as { p_project_id: string; p_to: string; p_actor: string | null; p_comment?: string | null };
  const project = db.table("projects").find((p) => p.id === p_project_id);
  if (!project) throw new RpcError("project_not_found", "P0002");
  if (project.stage === p_to) throw new RpcError("status_unchanged");
  const from = project.stage as string;
  project.stage = p_to;
  project.updated_at = now();
  insert(db, "project_status_history", {
    application_id: project.application_id ?? null,
    project_id: project.id,
    kind: "project_stage",
    from_value: from,
    to_value: p_to,
    changed_by: p_actor,
    comment: p_comment ?? null,
    notification_status: "sent",
  });
  if (project.owner_id) {
    enqueueNotification(db, String(project.owner_id), "stage_changed", { project: String(project.name), stage: p_to, comment: p_comment ?? null }, project.application_id ? `/dashboard/projects/${project.application_id}` : "/dashboard");
  }
  insert(db, "audit_logs", { actor_id: p_actor, action: "project.stage_changed", entity: "projects", entity_id: project.id, meta: { from, to: p_to } });
  return { project_id: project.id, from, to: p_to };
};

const enqueueNotificationRpc: RpcFn = (db, args) => {
  const { p_profile, p_type, p_data, p_link } = args as { p_profile: string; p_type: string; p_data: Record<string, unknown>; p_link: string | null };
  return enqueueNotification(db, p_profile, p_type, p_data ?? {}, p_link ?? null).id;
};

export const demoRpcs: Record<string, RpcFn> = {
  change_application_status: changeApplicationStatus,
  change_project_stage: changeProjectStage,
  enqueue_notification: enqueueNotificationRpc,
};
