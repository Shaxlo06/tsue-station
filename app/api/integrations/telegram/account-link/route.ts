import { NextResponse } from "next/server";
import { accountLinkSchema, consumeLinkCode, guardIntegrationRequest, recordInboundEvent, finishInboundEvent } from "@/lib/integrations/telegram";

/** POST /api/integrations/telegram/account-link — bot submits the one-time code the user got on the web. */
export async function POST(request: Request) {
  const guard = guardIntegrationRequest(request, "api");
  if (!guard.ok) return guard.response;
  const body = await request.json().catch(() => null);
  const parsed = accountLinkSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const event = await recordInboundEvent("account.link", `link:${parsed.data.telegram_user_id}:${Date.now()}`, { user: parsed.data.telegram_user_id });
  const linked = await consumeLinkCode(parsed.data);
  await finishInboundEvent(event.id, linked ? "processed" : "rejected", linked ? {} : { error: "invalid_or_expired_code" });
  if (!linked) return NextResponse.json({ error: "invalid_or_expired_code" }, { status: 400 });
  return NextResponse.json({ linked: true });
}
