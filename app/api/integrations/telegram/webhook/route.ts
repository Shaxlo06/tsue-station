import { NextResponse } from "next/server";
import { guardIntegrationRequest, recordInboundEvent, finishInboundEvent } from "@/lib/integrations/telegram";

/** POST /api/integrations/telegram/webhook — Telegram Bot API webhook (secret_token header). Phase 2. */
export async function POST(request: Request) {
  const guard = guardIntegrationRequest(request, "webhook");
  if (!guard.ok) return guard.response;
  const body = (await request.json().catch(() => null)) as { update_id?: number } | null;
  if (!body || typeof body.update_id !== "number") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const event = await recordInboundEvent("webhook.update", `update:${body.update_id}`, body);
  if (!event.fresh) return NextResponse.json({ ok: true, duplicate: true });
  // Conversation handling is implemented by the Phase 2 bot service.
  await finishInboundEvent(event.id, "processed");
  return NextResponse.json({ ok: true, handled: false });
}
