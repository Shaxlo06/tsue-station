import type { Locale, SurveyCategory } from "@/lib/telegram/catalog";

export type TelegramUser = {
  id: string;
  telegram_user_id: string;
  telegram_chat_id: string;
  telegram_username: string | null;
  full_name: string | null;
  phone: string | null;
  language: Locale | null;
  user_category: SurveyCategory | null;
  personal_data_consent: boolean;
  is_temporary: boolean;
  completed_at: string | null;
};

export type SessionState =
  | "language"
  | "category"
  | "full_name"
  | "phone"
  | "survey"
  | "review"
  | "edit_select"
  | "edit_name"
  | "edit_phone"
  | "edit_question"
  | "completed";

export type SurveyStatus = "not_started" | "in_progress" | "awaiting_confirmation" | "completed";

export type TelegramSession = {
  id: string;
  user_id: string;
  state: SessionState;
  current_question_order: number;
  survey_status: SurveyStatus;
  editing_question_order: number | null;
};

export type SurveyQuestion = {
  id: string;
  question_key: string;
  category: SurveyCategory;
  position: number;
  answer_type: "text" | "researcher_status";
  prompt_uz: string;
  prompt_ru: string;
  prompt_en: string;
};

export type SurveyAnswer = {
  question_id: string;
  response_text: string;
  survey_questions: SurveyQuestion | SurveyQuestion[];
};

export type TelegramFrom = {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

export type TelegramMessage = {
  message_id: number;
  from?: TelegramFrom;
  chat: { id: number; type: string };
  text?: string;
  contact?: { phone_number: string; first_name: string; last_name?: string; user_id?: number };
};

export type TelegramCallbackQuery = {
  id: string;
  from: TelegramFrom;
  message?: TelegramMessage;
  data?: string;
};

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
};

export type InlineKeyboardMarkup = {
  inline_keyboard: Array<Array<{ text: string; callback_data: string }>>;
};

export type ReplyKeyboardMarkup = {
  keyboard: Array<Array<{ text: string; request_contact?: boolean }>>;
  resize_keyboard: boolean;
  one_time_keyboard: boolean;
};

export type ReplyKeyboardRemove = { remove_keyboard: true };

