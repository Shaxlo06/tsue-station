import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { dispatchOutbox } from "@/lib/services/dispatch";

/** Cron endpoint: delivers the notification outbox. Authorization: Bearer CRON_SECRET. */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const provided = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok = secret.length >= 16 && provided.length === secret.length && timingSafeEqual(Buffer.from(provided), Buffer.from(secret));
  if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await dispatchOutbox());
}
export const GET = handle;
export const POST = handle;
