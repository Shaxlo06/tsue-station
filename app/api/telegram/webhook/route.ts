import { NextResponse } from "next/server";
import { processTelegramUpdate } from "@/lib/telegram/bot";
import { claimUpdate, finishUpdate, maintenanceCleanup, releaseUpdate } from "@/lib/telegram/repository";
import { parseTelegramUpdate, verifyWebhookSecret } from "@/lib/telegram/webhook";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  if (!verifyWebhookSecret(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 1_000_000) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }
  const update = parseTelegramUpdate(await request.json().catch(() => null));
  if (!update) return NextResponse.json({ error: "invalid_update" }, { status: 400 });

  let claimed = false;
  try {
    claimed = await claimUpdate(update.update_id);
    if (!claimed) return NextResponse.json({ ok: true, duplicate: true });
    await processTelegramUpdate(update);
    await finishUpdate(update.update_id);
    await maintenanceCleanup().catch(() => undefined);
    return NextResponse.json({ ok: true });
  } catch {
    if (claimed) await releaseUpdate(update.update_id).catch(() => undefined);
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
