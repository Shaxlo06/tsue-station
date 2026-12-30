import { NextResponse } from "next/server";
import { AuthError, requirePermission } from "@/lib/auth/session";
import { getCompetitionAdmin } from "@/lib/services/competitions";
import { toCsv, toXlsx, type Report } from "@/lib/services/reports";
import { audit } from "@/lib/services/audit";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requirePermission("content.manage");
    const { id } = await params;
    const data = /^[0-9a-f-]{36}$/i.test(id) ? await getCompetitionAdmin(actor, id) : null;
    if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const report: Report = {
      columns: ["Reference", "Submitted", "Status", "Project", "Category", "Team", "Full name", "Email", "Phone", "Average score", "Description", "Answers"],
      rows: data.applications.map((a) => [a.reference_no, a.created_at, a.status, a.project_name, a.category, a.team_name, a.full_name, a.email, a.phone, a.score, a.description, a.answers.map((x) => `${x.q}: ${x.a}`).join("\n")]),
    };
    const format = new URL(request.url).searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
    await audit(actor.id, "competition.exported", "competitions", id, { format, rows: report.rows.length });
    const headers = { "content-disposition": `attachment; filename="${data.competition.slug.replace(/[^a-z0-9-]/g, "")}.${format}"`, "cache-control": "no-store" };
    if (format === "xlsx") return new NextResponse(new Uint8Array(await toXlsx(report, "Applications")), { headers: { ...headers, "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } });
    return new NextResponse(toCsv(report), { headers: { ...headers, "content-type": "text/csv; charset=utf-8" } });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.kind }, { status: e.kind === "unauthenticated" ? 401 : 403 });
    console.error("[competition export]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
