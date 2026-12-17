import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { TelegramUpdate } from "@/lib/telegram/types";

function constantTimeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyWebhookSecret(request: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const provided = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  return Boolean(expected && provided && constantTimeEqual(provided, expected));
}

export function parseTelegramUpdate(value: unknown): TelegramUpdate | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<TelegramUpdate>;
  if (!Number.isSafeInteger(candidate.update_id) || (candidate.update_id as number) < 0) return null;
  if (!candidate.message && !candidate.callback_query) return null;
  return candidate as TelegramUpdate;
}

