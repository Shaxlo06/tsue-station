import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Locale, SurveyCategory } from "@/lib/telegram/catalog";
import type { SessionState, SurveyAnswer, SurveyQuestion, SurveyStatus, TelegramSession, TelegramUser } from "@/lib/telegram/types";

function db() {
  return createSupabaseAdminClient();
}

function fail(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

export async function claimUpdate(updateId: number): Promise<boolean> {
  const { error } = await db().from("processed_telegram_updates").insert({ update_id: String(updateId) });
  if (error?.code === "23505") return false;
  fail("claim update", error);
  return true;
}

export async function finishUpdate(updateId: number) {
  const { error } = await db()
    .from("processed_telegram_updates")
    .update({ processed_at: new Date().toISOString() })
    .eq("update_id", String(updateId));
  fail("finish update", error);
}

export async function releaseUpdate(updateId: number) {
  const { error } = await db().from("processed_telegram_updates").delete().eq("update_id", String(updateId));
  fail("release update", error);
}

export async function maintenanceCleanup() {
  const { error } = await db().rpc("cleanup_telegram_bot_data");
  fail("telegram cleanup", error);
}

export async function getOrCreateUser(identity: {
  telegramUserId: string;
  telegramChatId: string;
  username?: string;
}): Promise<TelegramUser> {
  const client = db();
  const existing = await client.from("telegram_users").select("*").eq("telegram_user_id", identity.telegramUserId).maybeSingle();
  fail("read telegram user", existing.error);
  if (existing.data) {
    const updated = await client
      .from("telegram_users")
      .update({
        telegram_chat_id: identity.telegramChatId,
        telegram_username: identity.username ?? null,
        last_seen_at: new Date().toISOString(),
      })
      .eq("id", existing.data.id)
      .select("*")
      .single();
    fail("update telegram user", updated.error);
    return updated.data as TelegramUser;
  }
  const inserted = await client
    .from("telegram_users")
    .insert({
      telegram_user_id: identity.telegramUserId,
      telegram_chat_id: identity.telegramChatId,
      telegram_username: identity.username ?? null,
    })
    .select("*")
    .single();
  if (inserted.error?.code === "23505") return getOrCreateUser(identity);
  fail("create telegram user", inserted.error);
  return inserted.data as TelegramUser;
}

export async function ensureSession(userId: string): Promise<TelegramSession> {
  const client = db();
  const current = await client.from("telegram_sessions").select("*").eq("user_id", userId).maybeSingle();
  fail("read telegram session", current.error);
  if (current.data) return current.data as TelegramSession;
  const inserted = await client.from("telegram_sessions").insert({ user_id: userId }).select("*").single();
  if (inserted.error?.code === "23505") return ensureSession(userId);
  fail("create telegram session", inserted.error);
  return inserted.data as TelegramSession;
}

export async function updateUser(userId: string, values: Partial<{
  full_name: string;
  phone: string;
  language: Locale;
  user_category: SurveyCategory;
}>): Promise<TelegramUser> {
  const { data, error } = await db()
    .from("telegram_users")
    .update({ ...values, expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() })
    .eq("id", userId)
    .select("*")
    .single();
  fail("update telegram profile", error);
  return data as TelegramUser;
}

export async function updateSession(
  userId: string,
  values: Partial<{
    state: SessionState;
    current_question_order: number;
    survey_status: SurveyStatus;
    editing_question_order: number | null;
  }>,
): Promise<TelegramSession> {
  const { data, error } = await db()
    .from("telegram_sessions")
    .update({ ...values, last_activity_at: new Date().toISOString() })
    .eq("user_id", userId)
    .select("*")
    .single();
  fail("update telegram session", error);
  return data as TelegramSession;
}

export async function getQuestions(category: SurveyCategory): Promise<SurveyQuestion[]> {
  const { data, error } = await db().from("survey_questions").select("*").eq("category", category).order("position");
  fail("read survey questions", error);
  return (data ?? []) as SurveyQuestion[];
}

export async function saveResponse(userId: string, questionId: string, responseText: string) {
  const { error } = await db()
    .from("survey_responses")
    .upsert(
      { user_id: userId, question_id: questionId, response_text: responseText, answered_at: new Date().toISOString() },
      { onConflict: "user_id,question_id" },
    );
  fail("save survey response", error);
}

export async function getResponses(userId: string): Promise<SurveyAnswer[]> {
  const { data, error } = await db()
    .from("survey_responses")
    .select("question_id,response_text,survey_questions(*)")
    .eq("user_id", userId);
  fail("read survey responses", error);
  return (data ?? []) as unknown as SurveyAnswer[];
}

export async function startSubmission(userId: string, category: SurveyCategory) {
  const { error } = await db()
    .from("survey_submissions")
    .upsert({ user_id: userId, category, status: "in_progress" }, { onConflict: "user_id" });
  fail("start survey submission", error);
}

export async function awaitConfirmation(userId: string, category: SurveyCategory) {
  const client = db();
  const submission = await client
    .from("survey_submissions")
    .upsert({ user_id: userId, category, status: "awaiting_confirmation" }, { onConflict: "user_id" });
  fail("prepare survey submission", submission.error);
  return updateSession(userId, { state: "review", survey_status: "awaiting_confirmation", editing_question_order: null });
}

export async function completeSubmission(userId: string) {
  const { error } = await db().rpc("complete_telegram_survey", { p_user_id: userId });
  fail("complete survey submission", error);
}
