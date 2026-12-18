import { afterEach, describe, expect, it } from "vitest";
import { categories, locales, questionsFor, researcherStatuses, surveyQuestions } from "@/lib/telegram/catalog";
import { parseTelegramUpdate, verifyWebhookSecret } from "@/lib/telegram/webhook";
import { isAdminTelegramId, splitTelegramMessage, validatePhone } from "@/lib/telegram/utils";

describe("Telegram survey catalog", () => {
  it("contains exactly the required 36 category questions", () => {
    expect(surveyQuestions).toHaveLength(36);
    expect(questionsFor("student")).toHaveLength(10);
    expect(questionsFor("researcher")).toHaveLength(10);
    expect(questionsFor("staff")).toHaveLength(8);
    expect(questionsFor("partner")).toHaveLength(8);
  });

  it("has contiguous positions and complete three-language prompts", () => {
    for (const category of categories) {
      const questions = questionsFor(category);
      expect(questions.map((question) => question.position)).toEqual(
        Array.from({ length: questions.length }, (_, index) => index + 1),
      );
      for (const question of questions) {
        for (const locale of locales) expect(question.text[locale].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("uses buttons only for the first researcher question", () => {
    const selectable = surveyQuestions.filter((question) => question.answerType !== "text");
    expect(selectable.map(({ category, position, answerType }) => ({ category, position, answerType }))).toEqual([
      { category: "researcher", position: 1, answerType: "researcher_status" },
    ]);
    expect(Object.keys(researcherStatuses)).toHaveLength(5);
  });
});

describe("Telegram input helpers", () => {
  afterEach(() => delete process.env.ADMIN_TELEGRAM_IDS);

  it("checks administrator IDs from the environment", () => {
    process.env.ADMIN_TELEGRAM_IDS = "123, 456;789";
    expect(isAdminTelegramId(456)).toBe(true);
    expect(isAdminTelegramId(999)).toBe(false);
  });

  it("accepts reasonable manual phone formats and rejects malformed values", () => {
    expect(validatePhone("+998 90 123-45-67")).toBe("+998 90 123-45-67");
    expect(validatePhone("901234567")).toBe("901234567");
    expect(validatePhone("hello")).toBeNull();
    expect(validatePhone("123")).toBeNull();
  });

  it("splits long review messages within Telegram limits", () => {
    const chunks = splitTelegramMessage(Array.from({ length: 100 }, (_, index) => `${index}: ${"x".repeat(50)}`).join("\n"), 300);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 300)).toBe(true);
    expect(chunks.join("\n")).toContain("99:");
  });
});

describe("Telegram webhook security", () => {
  afterEach(() => delete process.env.TELEGRAM_WEBHOOK_SECRET);

  it("requires an exact secret header", () => {
    process.env.TELEGRAM_WEBHOOK_SECRET = "a-strong-webhook-secret";
    expect(
      verifyWebhookSecret(
        new Request("https://example.test/api/telegram/webhook", {
          headers: { "x-telegram-bot-api-secret-token": "a-strong-webhook-secret" },
        }),
      ),
    ).toBe(true);
    expect(verifyWebhookSecret(new Request("https://example.test/api/telegram/webhook"))).toBe(false);
  });

  it("rejects malformed updates", () => {
    expect(parseTelegramUpdate({ update_id: 1, message: { chat: { id: 1, type: "private" } } })?.update_id).toBe(1);
    expect(parseTelegramUpdate({ update_id: -1, message: {} })).toBeNull();
    expect(parseTelegramUpdate({ update_id: 2 })).toBeNull();
    expect(parseTelegramUpdate(null)).toBeNull();
  });
});
