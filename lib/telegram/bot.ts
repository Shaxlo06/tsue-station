import "server-only";
import {
  categories,
  categoryLabels,
  isCategory,
  isLocale,
  isResearcherStatus,
  locales,
  researcherStatuses,
  type Locale,
} from "@/lib/telegram/catalog";
import { adminKeyboard, adminReportFilename, adminStatisticsText, createAdminWorkbook } from "@/lib/telegram/admin";
import { answerCallbackQuery, sendDocument, sendMessage } from "@/lib/telegram/api";
import { copy, languageNames, surveyIntroductions } from "@/lib/telegram/i18n";
import {
  awaitConfirmation,
  completeSubmission,
  ensureSession,
  getOrCreateUser,
  getQuestions,
  getResponses,
  saveResponse,
  startSubmission,
  updateSession,
  updateUser,
} from "@/lib/telegram/repository";
import type {
  InlineKeyboardMarkup,
  SurveyQuestion,
  TelegramCallbackQuery,
  TelegramMessage,
  TelegramSession,
  TelegramUpdate,
  TelegramUser,
} from "@/lib/telegram/types";
import { isAdminTelegramId, safeTelegramId, splitTelegramMessage, validatePhone } from "@/lib/telegram/utils";

type Context = { user: TelegramUser; session: TelegramSession; chatId: string };

const welcomeText = "🚀 <b>TSUE STATION’ga xush kelibsiz!</b>\n\nMuloqot tilini tanlang:";

function localeOf(user: TelegramUser): Locale {
  return user.language ?? "uz";
}

function questionPrompt(question: SurveyQuestion, locale: Locale) {
  return question[`prompt_${locale}`];
}

function languageKeyboard(): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [{ text: "🇺🇿 O‘zbekcha", callback_data: "lang:uz" }],
      [{ text: "🇷🇺 Русский", callback_data: "lang:ru" }],
      [{ text: "🇬🇧 English", callback_data: "lang:en" }],
    ],
  };
}

function categoryKeyboard(locale: Locale): InlineKeyboardMarkup {
  return { inline_keyboard: categories.map((category) => [{ text: categoryLabels[category][locale], callback_data: `category:${category}` }]) };
}

function phoneKeyboard(locale: Locale) {
  return {
    keyboard: [[{ text: copy[locale].sharePhone, request_contact: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  };
}

function researchStatusKeyboard(locale: Locale, includeBack: boolean): InlineKeyboardMarkup {
  const rows: InlineKeyboardMarkup["inline_keyboard"] = Object.entries(researcherStatuses).map(([status, labels]) => [
    { text: labels[locale], callback_data: `research:${status}` },
  ]);
  if (includeBack) rows.push([{ text: copy[locale].back, callback_data: "nav:back" }]);
  return { inline_keyboard: rows };
}

async function showWelcome(chatId: string) {
  await sendMessage(chatId, welcomeText, { parseMode: "HTML", replyMarkup: languageKeyboard() });
}

async function showCategory(chatId: string, locale: Locale) {
  await sendMessage(chatId, `<b>${copy[locale].categoryPrompt}</b>`, { parseMode: "HTML", replyMarkup: categoryKeyboard(locale) });
}

async function showFullNamePrompt(chatId: string, locale: Locale) {
  await sendMessage(chatId, copy[locale].askFullName, { replyMarkup: { remove_keyboard: true } });
}

async function showPhonePrompt(chatId: string, locale: Locale) {
  await sendMessage(chatId, copy[locale].askPhone, { replyMarkup: phoneKeyboard(locale) });
}

async function showQuestion(context: Context, order = context.session.current_question_order, editing = false) {
  const { user, chatId } = context;
  if (!user.user_category) throw new Error("Survey category is missing");
  const locale = localeOf(user);
  const questions = await getQuestions(user.user_category);
  const question = questions.find((item) => item.position === order);
  if (!question) throw new Error(`Survey question ${order} is missing`);
  const heading = copy[locale].question(order, questions.length);
  const text = `<b>${heading}</b>\n\n${questionPrompt(question, locale)}${editing ? `\n\n<i>${copy[locale].currentAnswerWillChange}</i>` : ""}`;
  if (question.answer_type === "researcher_status") {
    await sendMessage(chatId, text, { parseMode: "HTML", replyMarkup: researchStatusKeyboard(locale, !editing && order > 1) });
    return;
  }
  const replyMarkup = !editing && order > 1 ? { inline_keyboard: [[{ text: copy[locale].back, callback_data: "nav:back" }]] } : undefined;
  await sendMessage(chatId, text, { parseMode: "HTML", replyMarkup });
}

async function startSurvey(context: Context) {
  const { user, chatId } = context;
  if (!user.user_category) throw new Error("Survey category is missing");
  await startSubmission(user.id, user.user_category);
  const session = await updateSession(user.id, {
    state: "survey",
    survey_status: "in_progress",
    current_question_order: 1,
    editing_question_order: null,
  });
  const locale = localeOf(user);
  await sendMessage(chatId, surveyIntroductions[user.user_category][locale], {
    parseMode: "HTML",
    replyMarkup: { remove_keyboard: true },
  });
  await showQuestion({ ...context, session });
}

async function saveSurveyAnswer(context: Context, responseText: string) {
  const { user, session } = context;
  if (!user.user_category) throw new Error("Survey category is missing");
  const questions = await getQuestions(user.user_category);
  const question = questions.find((item) => item.position === session.current_question_order);
  if (!question) throw new Error("Current survey question is missing");
  await saveResponse(user.id, question.id, responseText);
  if (session.current_question_order >= questions.length) {
    const nextSession = await awaitConfirmation(user.id, user.user_category);
    await showReview({ ...context, session: nextSession });
    return;
  }
  const nextSession = await updateSession(user.id, { current_question_order: session.current_question_order + 1 });
  await showQuestion({ ...context, session: nextSession });
}

function editKeyboard(locale: Locale, questionCount: number): InlineKeyboardMarkup {
  const questionButtons = Array.from({ length: questionCount }, (_, index) => ({
    text: copy[locale].editQuestion(index + 1),
    callback_data: `edit:q:${index + 1}`,
  }));
  const rows: InlineKeyboardMarkup["inline_keyboard"] = [
    [{ text: copy[locale].editFullName, callback_data: "edit:name" }],
    [{ text: copy[locale].editPhone, callback_data: "edit:phone" }],
  ];
  for (let index = 0; index < questionButtons.length; index += 2) rows.push(questionButtons.slice(index, index + 2));
  rows.push([{ text: copy[locale].confirm, callback_data: "review:confirm" }]);
  return { inline_keyboard: rows };
}

async function showEditMenu(context: Context) {
  const { user, chatId } = context;
  if (!user.user_category) throw new Error("Survey category is missing");
  const locale = localeOf(user);
  const questions = await getQuestions(user.user_category);
  await sendMessage(chatId, copy[locale].editPrompt, { replyMarkup: editKeyboard(locale, questions.length) });
}

async function showReview(context: Context) {
  const { user, chatId } = context;
  if (!user.user_category) throw new Error("Survey category is missing");
  const locale = localeOf(user);
  const questions = await getQuestions(user.user_category);
  const responses = await getResponses(user.id);
  const responseMap = new Map(responses.map((response) => [response.question_id, response.response_text]));
  const lines = [
    copy[locale].reviewTitle,
    "",
    copy[locale].profileTitle,
    `${copy[locale].fullName}: ${user.full_name ?? "—"}`,
    `${copy[locale].phone}: ${user.phone ?? "—"}`,
    `${copy[locale].language}: ${languageNames[locale]}`,
    `${copy[locale].category}: ${categoryLabels[user.user_category][locale]}`,
    "",
    copy[locale].answersTitle,
    "",
  ];
  for (const question of questions) {
    lines.push(`${question.position}. ${questionPrompt(question, locale)}`);
    lines.push(responseMap.get(question.id) ?? "—");
    lines.push("");
  }
  for (const chunk of splitTelegramMessage(lines.join("\n"))) await sendMessage(chatId, chunk);
  await sendMessage(chatId, copy[locale].consent, {
    replyMarkup: {
      inline_keyboard: [
        [{ text: copy[locale].confirm, callback_data: "review:confirm" }],
        [{ text: copy[locale].edit, callback_data: "review:edit" }],
      ],
    },
  });
}

async function resume(context: Context) {
  const { user, session, chatId } = context;
  const locale = localeOf(user);
  switch (session.state) {
    case "language":
      await showWelcome(chatId);
      break;
    case "category":
      await showCategory(chatId, locale);
      break;
    case "full_name":
    case "edit_name":
      await showFullNamePrompt(chatId, locale);
      break;
    case "phone":
    case "edit_phone":
      await showPhonePrompt(chatId, locale);
      break;
    case "survey":
      await showQuestion(context);
      break;
    case "review":
      await showReview(context);
      break;
    case "edit_select":
      await showEditMenu(context);
      break;
    case "edit_question":
      await showQuestion(context, session.editing_question_order ?? session.current_question_order, true);
      break;
    case "completed":
      await sendMessage(chatId, copy[locale].alreadyCompleted);
      break;
  }
}

async function contextFor(from: { id: number; username?: string }, chatId: number): Promise<Context> {
  const telegramUserId = safeTelegramId(from.id);
  const telegramChatId = safeTelegramId(chatId);
  const user = await getOrCreateUser({ telegramUserId, telegramChatId, username: from.username });
  const session = await ensureSession(user.id);
  return { user, session, chatId: telegramChatId };
}

async function handleStart(message: TelegramMessage) {
  if (!message.from || message.chat.type !== "private") return;
  const context = await contextFor(message.from, message.chat.id);
  if (context.session.state !== "language" && context.session.state !== "completed") {
    await sendMessage(context.chatId, copy[localeOf(context.user)].resume);
  }
  await resume(context);
}

async function acceptPhone(context: Context, phone: string) {
  const locale = localeOf(context.user);
  const user = await updateUser(context.user.id, { phone });
  if (context.session.state === "edit_phone") {
    const session = await updateSession(user.id, { state: "review" });
    await sendMessage(context.chatId, copy[locale].editSaved, { replyMarkup: { remove_keyboard: true } });
    await showReview({ ...context, user, session });
    return;
  }
  await startSurvey({ ...context, user });
}

async function handleContact(context: Context, message: TelegramMessage) {
  const locale = localeOf(context.user);
  if (context.session.state !== "phone" && context.session.state !== "edit_phone") {
    await sendMessage(context.chatId, copy[locale].textRequired);
    return;
  }
  if (message.contact?.user_id !== undefined && message.contact.user_id !== message.from?.id) {
    await sendMessage(context.chatId, copy[locale].foreignContact, { replyMarkup: phoneKeyboard(locale) });
    return;
  }
  const phone = message.contact ? validatePhone(message.contact.phone_number) : null;
  if (!phone) {
    await sendMessage(context.chatId, copy[locale].invalidPhone, { replyMarkup: phoneKeyboard(locale) });
    return;
  }
  await acceptPhone(context, phone);
}

async function handleText(context: Context, text: string) {
  const locale = localeOf(context.user);
  if (!text.trim()) {
    await sendMessage(context.chatId, copy[locale].emptyAnswer);
    return;
  }
  if (text.startsWith("/")) {
    await sendMessage(context.chatId, copy[locale].unsupportedCommand);
    await resume(context);
    return;
  }
  switch (context.session.state) {
    case "language":
    case "category":
    case "edit_select":
    case "review":
      await sendMessage(context.chatId, copy[locale].useButtons);
      return;
    case "full_name": {
      const user = await updateUser(context.user.id, { full_name: text.trim() });
      const session = await updateSession(user.id, { state: "phone" });
      await showPhonePrompt(context.chatId, localeOf(user));
      context.user = user;
      context.session = session;
      return;
    }
    case "edit_name": {
      const user = await updateUser(context.user.id, { full_name: text.trim() });
      const session = await updateSession(user.id, { state: "review" });
      await sendMessage(context.chatId, copy[locale].editSaved);
      await showReview({ ...context, user, session });
      return;
    }
    case "phone":
    case "edit_phone": {
      const phone = validatePhone(text);
      if (!phone) {
        await sendMessage(context.chatId, copy[locale].invalidPhone, { replyMarkup: phoneKeyboard(locale) });
        return;
      }
      await acceptPhone(context, phone);
      return;
    }
    case "survey": {
      if (!context.user.user_category) throw new Error("Survey category is missing");
      const questions = await getQuestions(context.user.user_category);
      const question = questions.find((item) => item.position === context.session.current_question_order);
      if (question?.answer_type !== "text") {
        await sendMessage(context.chatId, copy[locale].useButtons);
        return;
      }
      await saveSurveyAnswer(context, text);
      return;
    }
    case "edit_question": {
      if (!context.user.user_category) throw new Error("Survey category is missing");
      const order = context.session.editing_question_order;
      const questions = await getQuestions(context.user.user_category);
      const question = questions.find((item) => item.position === order);
      if (!question) throw new Error("Edited survey question is missing");
      if (question.answer_type !== "text") {
        await sendMessage(context.chatId, copy[locale].useButtons);
        return;
      }
      await saveResponse(context.user.id, question.id, text);
      const session = await updateSession(context.user.id, { state: "review", editing_question_order: null });
      await sendMessage(context.chatId, copy[locale].editSaved);
      await showReview({ ...context, session });
      return;
    }
    case "completed":
      await sendMessage(context.chatId, copy[locale].alreadyCompleted);
      return;
  }
}

async function handleMessage(message: TelegramMessage) {
  if (!message.from || message.chat.type !== "private") return;
  if (message.text && /^\/admin(?:@\w+)?(?:\s|$)/.test(message.text)) {
    const chatId = safeTelegramId(message.chat.id);
    if (!isAdminTelegramId(message.from.id)) {
      await sendMessage(chatId, "⛔ Administrator huquqi mavjud emas.");
      return;
    }
    await sendMessage(chatId, "🔐 <b>Administrator menyusi</b>", { parseMode: "HTML", replyMarkup: adminKeyboard });
    return;
  }
  if (message.text && /^\/start(?:@\w+)?(?:\s|$)/.test(message.text)) {
    await handleStart(message);
    return;
  }
  const context = await contextFor(message.from, message.chat.id);
  if (message.contact) {
    await handleContact(context, message);
    return;
  }
  if (typeof message.text === "string") {
    await handleText(context, message.text);
    return;
  }
  await sendMessage(context.chatId, copy[localeOf(context.user)].textRequired);
}

async function handleCallback(callback: TelegramCallbackQuery) {
  await answerCallbackQuery(callback.id);
  if (!callback.message || callback.message.chat.type !== "private" || !callback.data) return;
  if (callback.data.startsWith("admin:")) {
    const chatId = safeTelegramId(callback.message.chat.id);
    if (!isAdminTelegramId(callback.from.id)) {
      await sendMessage(chatId, "⛔ Administrator huquqi mavjud emas.");
      return;
    }
    if (callback.data === "admin:stats") {
      await sendMessage(chatId, await adminStatisticsText(), { parseMode: "HTML", replyMarkup: adminKeyboard });
      return;
    }
    if (callback.data === "admin:excel") {
      await sendMessage(chatId, "⏳ Excel hisobot tayyorlanmoqda...");
      await sendDocument(chatId, await createAdminWorkbook(), adminReportFilename());
      return;
    }
  }
  const context = await contextFor(callback.from, callback.message.chat.id);
  const [action, value, extra] = callback.data.split(":");

  if (action === "lang" && value && isLocale(value) && context.session.state === "language") {
    const user = await updateUser(context.user.id, { language: value });
    const session = await updateSession(user.id, { state: "category" });
    await showCategory(context.chatId, value);
    context.user = user;
    context.session = session;
    return;
  }

  if (action === "category" && value && isCategory(value) && context.session.state === "category") {
    const user = await updateUser(context.user.id, { user_category: value });
    const session = await updateSession(user.id, { state: "full_name" });
    await showFullNamePrompt(context.chatId, localeOf(user));
    context.user = user;
    context.session = session;
    return;
  }

  if (action === "nav" && value === "back" && context.session.state === "survey") {
    const previous = Math.max(1, context.session.current_question_order - 1);
    const session = await updateSession(context.user.id, { current_question_order: previous });
    await showQuestion({ ...context, session });
    return;
  }

  if (action === "research" && value && isResearcherStatus(value)) {
    if (context.user.user_category !== "researcher") {
      await resume(context);
      return;
    }
    const questions = await getQuestions("researcher");
    if (context.session.state === "survey" && context.session.current_question_order === 1) {
      await saveSurveyAnswer(context, researcherStatuses[value][localeOf(context.user)]);
      return;
    }
    if (context.session.state === "edit_question" && context.session.editing_question_order === 1) {
      const question = questions.find((item) => item.position === 1);
      if (!question) throw new Error("Researcher status question is missing");
      await saveResponse(context.user.id, question.id, researcherStatuses[value][localeOf(context.user)]);
      const session = await updateSession(context.user.id, { state: "review", editing_question_order: null });
      await sendMessage(context.chatId, copy[localeOf(context.user)].editSaved);
      await showReview({ ...context, session });
      return;
    }
  }

  if (action === "review" && value === "edit" && context.session.state === "review") {
    const session = await updateSession(context.user.id, { state: "edit_select" });
    await showEditMenu({ ...context, session });
    return;
  }

  if (action === "review" && value === "confirm" && ["review", "edit_select"].includes(context.session.state)) {
    await completeSubmission(context.user.id);
    await sendMessage(context.chatId, copy[localeOf(context.user)].completed, {
      parseMode: "HTML",
      replyMarkup: { remove_keyboard: true },
    });
    return;
  }

  if (action === "edit" && context.session.state === "edit_select") {
    if (value === "name") {
      await updateSession(context.user.id, { state: "edit_name" });
      await showFullNamePrompt(context.chatId, localeOf(context.user));
      return;
    }
    if (value === "phone") {
      await updateSession(context.user.id, { state: "edit_phone" });
      await showPhonePrompt(context.chatId, localeOf(context.user));
      return;
    }
    if (value === "q" && extra && /^\d+$/.test(extra)) {
      const order = Number(extra);
      if (!context.user.user_category) throw new Error("Survey category is missing");
      const questions = await getQuestions(context.user.user_category);
      if (!questions.some((question) => question.position === order)) {
        await showEditMenu(context);
        return;
      }
      const session = await updateSession(context.user.id, { state: "edit_question", editing_question_order: order });
      await showQuestion({ ...context, session }, order, true);
      return;
    }
  }

  await resume(context);
}

export async function processTelegramUpdate(update: TelegramUpdate) {
  if (update.callback_query) {
    await handleCallback(update.callback_query);
    return;
  }
  if (update.message) await handleMessage(update.message);
}

export function validateCatalogShape() {
  return {
    locales: locales.length,
    categories: categories.length,
  };
}
