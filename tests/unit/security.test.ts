import { describe, expect, it } from "vitest";
import { guardIntegrationRequest } from "@/lib/integrations/telegram";
import { toCsv } from "@/lib/services/reports";
import { hashPassword, verifyPassword, PASSWORD_RULE } from "@/lib/security/password";
import { validateFileMeta } from "@/lib/services/documents";

describe("Telegram integration (Phase 1)", () => {
  it("returns a safe 503 when the integration is disabled", async () => {
    delete process.env.TELEGRAM_INTEGRATION_ENABLED;
    const r = guardIntegrationRequest(new Request("http://x/api", { method: "POST" }), "api");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(503);
  });

  it("rejects requests without the shared secret even when enabled", async () => {
    process.env.TELEGRAM_INTEGRATION_ENABLED = "true";
    process.env.TELEGRAM_INTEGRATION_API_KEY = "k".repeat(40);
    const bad = guardIntegrationRequest(new Request("http://x/api", { method: "POST", headers: { authorization: "Bearer wrong" } }), "api");
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.response.status).toBe(401);
    const good = guardIntegrationRequest(new Request("http://x/api", { method: "POST", headers: { authorization: `Bearer ${"k".repeat(40)}` } }), "api");
    expect(good.ok).toBe(true);
    delete process.env.TELEGRAM_INTEGRATION_ENABLED;
    delete process.env.TELEGRAM_INTEGRATION_API_KEY;
  });

  it("treats a short secret as not configured", () => {
    process.env.TELEGRAM_INTEGRATION_ENABLED = "true";
    process.env.TELEGRAM_WEBHOOK_SECRET = "short";
    const r = guardIntegrationRequest(new Request("http://x/hook", { method: "POST" }), "webhook");
    expect(!r.ok && r.response.status).toBe(503);
    delete process.env.TELEGRAM_INTEGRATION_ENABLED;
    delete process.env.TELEGRAM_WEBHOOK_SECRET;
  });
});

describe("exports", () => {
  it("neutralises CSV formula injection and quotes separators", () => {
    const csv = toCsv({ columns: ["a", "b"], rows: [["=HYPERLINK(\"x\")", "x,y"], ["+1", "-2"], ["@cmd", null]] });
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`"x,y"`);
    expect(csv).toContain("'+1,'-2");
    expect(csv).toContain("'@cmd,");
  });
});

describe("passwords and uploads", () => {
  it("hashes with salt and verifies", () => {
    const h = hashPassword("Strong123");
    expect(h).not.toContain("Strong123");
    expect(verifyPassword("Strong123", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
    expect(hashPassword("Strong123")).not.toBe(h);
  });
  it("enforces a minimum password policy", () => {
    expect(PASSWORD_RULE.test("short1")).toBe(false);
    expect(PASSWORD_RULE.test("longenough1")).toBe(true);
  });
  it("validates upload type, extension and size", () => {
    expect(() => validateFileMeta({ fileName: "a.pdf", mime: "application/pdf", size: 1000, kind: "pitch_deck" }, 20)).not.toThrow();
    expect(() => validateFileMeta({ fileName: "a.exe", mime: "application/pdf", size: 1000, kind: "pitch_deck" }, 20)).toThrow();
    expect(() => validateFileMeta({ fileName: "a.pdf", mime: "application/x-msdownload", size: 1000, kind: "pitch_deck" }, 20)).toThrow();
    expect(() => validateFileMeta({ fileName: "a.pdf", mime: "application/pdf", size: 21 * 1024 * 1024, kind: "pitch_deck" }, 20)).toThrow();
    expect(() => validateFileMeta({ fileName: "logo.pdf", mime: "application/pdf", size: 10, kind: "logo" }, 20)).toThrow();
  });
});
