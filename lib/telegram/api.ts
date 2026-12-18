import "server-only";
import type { InlineKeyboardMarkup, ReplyKeyboardMarkup, ReplyKeyboardRemove } from "@/lib/telegram/types";

type ReplyMarkup = InlineKeyboardMarkup | ReplyKeyboardMarkup | ReplyKeyboardRemove;

async function telegramRequest<T>(method: string, payload: Record<string, unknown>): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const result = (await response.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null;
  if (!response.ok || !result?.ok) throw new Error(`Telegram API ${method} failed: ${result?.description ?? response.status}`);
  return result.result as T;
}

export function sendMessage(
  chatId: string,
  text: string,
  options: { parseMode?: "HTML"; replyMarkup?: ReplyMarkup } = {},
) {
  return telegramRequest("sendMessage", {
    chat_id: chatId,
    text,
    ...(options.parseMode ? { parse_mode: options.parseMode } : {}),
    ...(options.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
  });
}

export function answerCallbackQuery(callbackQueryId: string) {
  return telegramRequest("answerCallbackQuery", { callback_query_id: callbackQueryId });
}

export async function sendDocument(chatId: string, document: Buffer, filename: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  const form = new FormData();
  form.append("chat_id", chatId);
  form.append(
    "document",
    new Blob([new Uint8Array(document)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename,
  );
  const response = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
    method: "POST",
    body: form,
    cache: "no-store",
  });
  const result = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
  if (!response.ok || !result?.ok) throw new Error(`Telegram API sendDocument failed: ${result?.description ?? response.status}`);
}

