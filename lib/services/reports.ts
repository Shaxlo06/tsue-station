import "server-only";
import { adminDb } from "@/lib/db";
import type { Application, Project } from "@/lib/types";

/**
 * Report definitions. Exports are aggregated or limited to operational fields — personal contact
 * data (phone, email) is never exported.
 */
export const REPORT_TYPES = [
  "applications_by_month",
  "applications_by_category",
  "applications_by_faculty",
  "applications_by_organization",
  "decisions",
  "active_incubation",
  "research_commercialization",
  "mentor_performance",
  "expert_results",
  "pilots",
  "investment",
  "commercialization",
  "dual_education",
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export type Report = { columns: string[]; rows: (string | number | null)[][] };

function inRange(date: string | null | undefined, from?: string, to?: string) {
  if (!date) return !from && !to;
  const d = date.slice(0, 10);
  return (!from || d >= from) && (!to || d <= to);
}

function groupCount<T>(items: T[], key: (x: T) => string | null | undefined): [string, number][] {
  const map = new Map<string, number>();
  for (const it of items) {
    const k = key(it) || "—";
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export async function buildReport(type: ReportType, from?: string, to?: string): Promise<Report> {
  const db = adminDb();
  const loadApps = async () =>
    (((await db.from("applications").select("id,reference_no,status,applicant_category,industry_code,faculty,organization,submitted_at,created_at,final_score,project_name,submission_source")).data ?? []) as Application[]).filter(
      (a) => a.status !== "draft" && inRange(a.submitted_at ?? a.created_at, from, to),
    );
  const loadProjects = async () => ((await db.from("projects").select("id,name,stage,applicant_category,industry_code,program_id,created_at")).data ?? []) as Project[];

  switch (type) {
    case "applications_by_month": {
      const apps = await loadApps();
      return { columns: ["month", "applications"], rows: groupCount(apps, (a) => (a.submitted_at ?? a.created_at).slice(0, 7)).sort((x, y) => x[0].localeCompare(y[0])) };
    }
    case "applications_by_category":
      return { columns: ["category", "applications"], rows: groupCount(await loadApps(), (a) => a.applicant_category) };
    case "applications_by_faculty":
      return { columns: ["faculty", "applications"], rows: groupCount(await loadApps(), (a) => a.faculty) };
    case "applications_by_organization":
      return { columns: ["organization", "applications"], rows: groupCount(await loadApps(), (a) => a.organization) };
    case "decisions": {
      const apps = (await loadApps()).filter((a) => ["approved", "rejected"].includes(a.status));
      return { columns: ["reference", "project", "category", "status", "final_score", "source"], rows: apps.map((a) => [a.reference_no, a.project_name, a.applicant_category, a.status, a.final_score, a.submission_source]) };
    }
    case "active_incubation": {
      const p = (await loadProjects()).filter((x) => ["incubation", "acceleration"].includes(x.stage));
      return { columns: ["project", "stage", "category", "industry"], rows: p.map((x) => [x.name, x.stage, x.applicant_category, x.industry_code]) };
    }
    case "research_commercialization": {
      const p = (await loadProjects()).filter((x) => x.applicant_category === "researcher");
      return { columns: ["project", "stage", "industry"], rows: p.map((x) => [x.name, x.stage, x.industry_code]) };
    }
    case "mentor_performance": {
      const [{ data: mentors }, { data: assignments }, { data: sessions }, { data: tasks }] = await Promise.all([
        db.from("mentors").select("id,full_name"),
        db.from("mentor_assignments").select("id,mentor_id,status"),
        db.from("mentorship_sessions").select("id,assignment_id,status,scheduled_at"),
        db.from("mentorship_tasks").select("id,assignment_id,status"),
      ]);
      type A = { id: string; mentor_id: string; status: string };
      type S = { assignment_id: string; status: string; scheduled_at: string };
      type T = { assignment_id: string; status: string };
      return {
        columns: ["mentor", "projects", "completed_sessions", "tasks_done", "tasks_total"],
        rows: ((mentors ?? []) as { id: string; full_name: string }[]).map((m) => {
          const as = ((assignments ?? []) as A[]).filter((a) => a.mentor_id === m.id).map((a) => a.id);
          const ss = ((sessions ?? []) as S[]).filter((s) => as.includes(s.assignment_id) && s.status === "completed" && inRange(s.scheduled_at, from, to));
          const ts = ((tasks ?? []) as T[]).filter((t) => as.includes(t.assignment_id));
          return [m.full_name, as.length, ss.length, ts.filter((t) => t.status === "done").length, ts.length];
        }),
      };
    }
    case "expert_results": {
      const { data } = await db.from("evaluations").select("application_id,status,total_score,recommendation,conflict_of_interest,submitted_at").eq("status", "submitted");
      type E = { application_id: string; total_score: number | null; recommendation: string | null; conflict_of_interest: boolean; submitted_at: string | null };
      const apps = Object.fromEntries((await loadApps()).map((a) => [a.id, a]));
      const rows = ((data ?? []) as E[]).filter((e) => apps[e.application_id] && inRange(e.submitted_at, from, to)).map((e) => [apps[e.application_id].reference_no, apps[e.application_id].project_name, e.total_score, e.recommendation, e.conflict_of_interest ? "yes" : "no"]);
      return { columns: ["reference", "project", "score", "recommendation", "conflict"], rows };
    }
    case "pilots":
    case "dual_education": {
      const { data } = await db.from("partner_projects").select("title,project_type,status,start_date,end_date").eq("project_type", type === "pilots" ? "pilot" : "dual_education");
      type P = { title: string; project_type: string; status: string; start_date: string | null; end_date: string | null };
      return { columns: ["title", "status", "start", "end"], rows: ((data ?? []) as P[]).filter((x) => !from && !to ? true : inRange(x.start_date, from, to)).map((x) => [x.title, x.status, x.start_date, x.end_date]) };
    }
    case "investment": {
      const { data } = await db.from("funding_records").select("project_id,source,funding_type,amount,currency,funded_on,is_verified");
      type F = { project_id: string; source: string; funding_type: string; amount: number; currency: string; funded_on: string; is_verified: boolean };
      const names = Object.fromEntries((await loadProjects()).map((p) => [p.id, p.name]));
      return { columns: ["project", "source", "type", "amount", "currency", "date", "verified"], rows: ((data ?? []) as F[]).filter((x) => inRange(x.funded_on, from, to)).map((x) => [names[x.project_id] ?? "", x.source, x.funding_type, Number(x.amount), x.currency, x.funded_on, x.is_verified ? "yes" : "no"]) };
    }
    case "commercialization": {
      const { data } = await db.from("commercialization_records").select("project_id,record_type,title,recorded_on,revenue");
      type C = { project_id: string; record_type: string; title: string; recorded_on: string; revenue: number | null };
      const names = Object.fromEntries((await loadProjects()).map((p) => [p.id, p.name]));
      return { columns: ["project", "type", "title", "date", "revenue"], rows: ((data ?? []) as C[]).filter((x) => inRange(x.recorded_on, from, to)).map((x) => [names[x.project_id] ?? "", x.record_type, x.title, x.recorded_on, x.revenue]) };
    }
  }
}

function csvCell(v: string | number | null) {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // Neutralise spreadsheet formula injection
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(report: Report) {
  return "﻿" + [report.columns, ...report.rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export async function toXlsx(report: Report, sheetName: string): Promise<Buffer> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "TSUE STATION";
  const ws = wb.addWorksheet(sheetName.slice(0, 31));
  ws.addRow(report.columns).font = { bold: true };
  for (const row of report.rows) ws.addRow(row.map((v) => (typeof v === "string" && /^[=+\-@]/.test(v) ? `'${v}` : v)));
  ws.columns.forEach((c) => (c.width = 22));
  return Buffer.from(await wb.xlsx.writeBuffer());
}
