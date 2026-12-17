import { NextResponse } from "next/server";
import { adminDb } from "@/lib/db";
import { guardIntegrationRequest, resolveVerifiedAccount } from "@/lib/integrations/telegram";

/** GET /api/integrations/telegram/applications/{id}/status?telegram_user_id=... */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = guardIntegrationRequest(request, "api");
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const userId = new URL(request.url).searchParams.get("telegram_user_id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d{1,20}$/.test(userId)) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const account = await resolveVerifiedAccount(userId);
  if (!account) return NextResponse.json({ error: "account_not_linked" }, { status: 403 });
  const { data } = await adminDb().from("applications").select("id,reference_no,status,updated_at,applicant_id").eq("id", id).maybeSingle();
  const app = data as { id: string; reference_no: string; status: string; updated_at: string; applicant_id: string } | null;
  if (!app || app.applicant_id !== account.profile_id) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ id: app.id, reference_no: app.reference_no, status: app.status, updated_at: app.updated_at });
}
