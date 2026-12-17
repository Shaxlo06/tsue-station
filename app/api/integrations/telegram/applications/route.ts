import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { finishInboundEvent, guardIntegrationRequest, recordInboundEvent, resolveVerifiedAccount, telegramApplicationSchema } from "@/lib/integrations/telegram";
import { createApplicationFromIntegration } from "@/lib/services/applications";
import type { ApplicationSubmitInput } from "@/lib/validations/application";

/** POST /api/integrations/telegram/applications — contract in docs/TELEGRAM_INTEGRATION.md */
export async function POST(request: Request) {
  const guard = guardIntegrationRequest(request, "api");
  if (!guard.ok) return guard.response;
  const body = await request.json().catch(() => null);
  const parsed = telegramApplicationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const event = await recordInboundEvent("application.submit", `app:${parsed.data.external_submission_id}`, body);
  const account = await resolveVerifiedAccount(parsed.data.telegram_user_id);
  if (!account) {
    await finishInboundEvent(event.id, "rejected", { error: "account_not_linked" });
    return NextResponse.json({ error: "account_not_linked" }, { status: 403 });
  }
  try {
    const { application, duplicate } = await createApplicationFromIntegration({
      source: "telegram",
      externalSubmissionId: parsed.data.external_submission_id,
      externalAccountId: account.id,
      profileId: account.profile_id,
      values: { ...(parsed.data.application as ApplicationSubmitInput), consent: true },
    });
    await finishInboundEvent(event.id, "processed", { applicationId: application.id });
    return NextResponse.json({ id: application.id, reference_no: application.reference_no, status: application.status, duplicate }, { status: duplicate ? 200 : 201 });
  } catch (e) {
    if (e instanceof ZodError) {
      await finishInboundEvent(event.id, "rejected", { error: "validation_failed" });
      return NextResponse.json({ error: "validation_failed", issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 422 });
    }
    await finishInboundEvent(event.id, "failed", { error: "internal" });
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
