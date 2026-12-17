import "server-only";
import { adminDb, must } from "@/lib/db";
import type { NotificationRow, SessionUser } from "@/lib/types";
import { can } from "@/lib/auth/permissions";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import type { TFunction } from "@/lib/i18n/messages";

export async function listNotifications(userId: string, limit = 50) {
  const { data } = await adminDb().from("notifications").select("*").eq("profile_id", userId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as NotificationRow[];
}

export async function unreadCount(userId: string) {
  const { count } = await adminDb().from("notifications").select("id", { count: "exact", head: true }).eq("profile_id", userId).is("read_at", null);
  return count ?? 0;
}

export async function markAllRead(userId: string) {
  await adminDb().from("notifications").update({ read_at: new Date().toISOString() }).eq("profile_id", userId).is("read_at", null);
}

/** Render a typed notification in the reader's language (title/body columns override for custom messages). */
export function renderNotification(n: NotificationRow, t: TFunction) {
  const d = n.data ?? {};
  switch (n.type) {
    case "status_changed":
      return { title: t("notifications.statusChanged"), body: t("notifications.statusChangedBody", { project: d.project ?? "", status: t(`appStatus.${d.status}`) }) + (d.comment ? ` ${d.comment}` : "") };
    case "stage_changed":
      return { title: t("notifications.stageChanged"), body: t("notifications.stageChangedBody", { project: d.project ?? "", stage: t(`stages.${d.stage}`) }) };
    case "submitted":
      return { title: t("notifications.submitted"), body: t("notifications.submittedBody", { project: d.project ?? "", ref: d.ref ?? "" }) };
    case "expert_assigned":
      return { title: t("notifications.expertAssigned"), body: d.project ?? "" };
    case "mentor_assigned":
      return { title: t("notifications.mentorAssigned"), body: d.project ?? "" };
    default:
      return { title: n.title ?? n.type, body: n.body ?? "" };
  }
}

/** Staff broadcast to users with a given role (in-app; external delivery via outbox when linked). */
export async function broadcast(actor: SessionUser, input: { role: string; title: string; body: string; link?: string }) {
  if (!can(actor.roles, "notifications.send")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data } = await db.from("user_roles").select("profile_id").eq("role_code", input.role);
  const ids = [...new Set(((data ?? []) as { profile_id: string }[]).map((r) => r.profile_id))];
  for (const id of ids) {
    must(await db.from("notifications").insert({ profile_id: id, type: "custom", data: {}, title: input.title, body: input.body, link: input.link || null, read_at: null }), "broadcast");
  }
  await audit(actor.id, "notification.broadcast", "notifications", null, { role: input.role, recipients: ids.length });
  return ids.length;
}
