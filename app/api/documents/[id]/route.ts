import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth/session";
import { getDocumentDownloadUrl } from "@/lib/services/documents";
import { ServiceError } from "@/lib/services/errors";

/** Authorized download: checks access, then redirects to a short-lived signed URL. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const url = await getDocumentDownloadUrl(user, id);
    if (!url) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.redirect(new URL(url, _request.url), { headers: { "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.kind }, { status: 401 });
    if (e instanceof ServiceError) return NextResponse.json({ error: "forbidden" }, { status: e.status === 404 ? 404 : 403 });
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
