import "server-only";
import { adminDb } from "@/lib/db";
import { isTelegramEnabled } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/messages";
import { renderNotification } from "./notifications";
import type { NotificationRow } from "@/lib/types";

type OutboxRow = { id: string; profile_id: string; channel: string; payload: { type: string; data: Record<string, string>; link: string | null; chat_id: string }; attempts: number };

const MAX_ATTEMPTS = 5;

/**
 * Delivers pending outbox items. In Phase 1 (Telegram disabled) items stay `pending` so nothing is
 * lost; once the bot is enabled they are delivered with exponential backoff retries.
 */
export async function dispatchOutbox(limit = 50) {
  if (!isTelegramEnabled() || !process.env.TELEGRAM_BOT_TOKEN) return { processed: 0, sent: 0, failed: 0, skipped: "telegram_disabled" as const };
  const db = adminDb();
  const { data } = await db.from("notification_outbox").select("*").eq("status", "pending").eq("channel", "telegram").lte("next_attempt_at", new Date().toISOString()).order("created_at", { ascending: true }).limit(limit);
  let sent = 0;
  let failed = 0;
  for (const item of (data ?? []) as OutboxRow[]) {
    const { data: profile } = await db.from("profiles").select("locale").eq("id", item.profile_id).maybeSingle();
    const t = getT((profile as { locale?: Locale } | null)?.locale ?? "uz");
    const text = renderNotification({ type: item.payload.type, data: item.payload.data ?? {} } as NotificationRow, t);
    try {
      const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: item.payload.chat_id, text: `${text.title}\n${text.body}` }),
      });
      if (!res.ok) throw new Error(`telegram ${res.status}`);
      await db.from("notification_outbox").update({ status: "sent", sent_at: new Date().toISOString(), attempts: item.attempts + 1, last_error: null }).eq("id", item.id);
      sent++;
    } catch (e) {
      const attempts = item.attempts + 1;
      const delayMin = 2 ** attempts;
      await db
        .from("notification_outbox")
        .update({ attempts, last_error: e instanceof Error ? e.message.slice(0, 300) : "error", status: attempts >= MAX_ATTEMPTS ? "failed" : "pending", next_attempt_at: new Date(Date.now() + delayMin * 60_000).toISOString() })
        .eq("id", item.id);
      failed++;
    }
  }
  return { processed: (data ?? []).length, sent, failed };
}
