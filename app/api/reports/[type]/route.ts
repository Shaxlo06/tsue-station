import { NextResponse } from "next/server";
import { AuthError, requirePermission } from "@/lib/auth/session";
import { buildReport, REPORT_TYPES, toCsv, toXlsx, type ReportType } from "@/lib/services/reports";
import { audit } from "@/lib/services/audit";

export async function GET(request: Request, { params }: { params: Promise<{ type: string }> }) {
  try {
    const actor = await requirePermission("reports.view");
    const { type } = await params;
    if (!REPORT_TYPES.includes(type as ReportType)) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const url = new URL(request.url);
    const date = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
    const from = date(url.searchParams.get("from"));
    const to = date(url.searchParams.get("to"));
    const format = url.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
    const report = await buildReport(type as ReportType, from, to);
    await audit(actor.id, "report.exported", "reports", type, { format, from, to, rows: report.rows.length });
    const filename = `tsue-station-${type}-${new Date().toISOString().slice(0, 10)}.${format}`;
    if (format === "xlsx") {
      const buf = await toXlsx(report, type);
      return new NextResponse(new Uint8Array(buf), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${filename}"`, "cache-control": "no-store" } });
    }
    return new NextResponse(toCsv(report), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"`, "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.kind }, { status: e.kind === "unauthenticated" ? 401 : 403 });
    console.error("[reports]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
