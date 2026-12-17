import { NextResponse } from "next/server";
import { guardIntegrationRequest } from "@/lib/integrations/telegram";

/**
 * POST /api/integrations/telegram/documents — reserved for Phase 2.
 * Documents will be uploaded through the same signed-upload flow as the web (lib/services/documents.ts).
 */
export async function POST(request: Request) {
  const guard = guardIntegrationRequest(request, "api");
  if (!guard.ok) return guard.response;
  return NextResponse.json({ error: "not_implemented", message: "Document upload via Telegram is planned for Phase 2." }, { status: 501 });
}
