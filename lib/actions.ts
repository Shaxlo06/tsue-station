import "server-only";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth/session";
import { ServiceError } from "@/lib/services/errors";

export type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Wrap a server action body: maps auth/validation/business errors to safe, translatable keys. */
export async function runAction<T>(fn: () => Promise<T>, message?: string): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data, message };
  } catch (e) {
    return toActionError(e);
  }
}

export function toActionError(e: unknown): { ok: false; error: string; fieldErrors?: Record<string, string> } {
  if (e instanceof AuthError) return { ok: false, error: "validation.forbidden" };
  if (e instanceof ServiceError) return { ok: false, error: e.key, ...(e.fieldErrors ? { fieldErrors: e.fieldErrors } : {}) };
  if (e instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of e.issues) {
      const key = issue.path.join(".");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message.startsWith("validation.") ? issue.message : "validation.invalid";
    }
    return { ok: false, error: "validation.invalid", fieldErrors };
  }
  // Never leak internals to the client.
  if (e && typeof e === "object" && "digest" in e) throw e; // let Next.js redirects/notFound propagate
  console.error("[action] unexpected error", e instanceof Error ? e.message : e);
  return { ok: false, error: "validation.generic" };
}
