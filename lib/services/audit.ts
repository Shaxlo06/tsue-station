import "server-only";
import { adminDb } from "@/lib/db";

/** Append-only audit trail. Never pass secrets, passwords or document contents in meta. */
export async function audit(actorId: string | null, action: string, entity: string, entityId: string | null, meta: Record<string, unknown> = {}) {
  const { error } = await adminDb().from("audit_logs").insert({ actor_id: actorId, action, entity, entity_id: entityId, meta });
  if (error) console.error("[audit] failed", action, error.message);
}
