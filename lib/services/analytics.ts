import "server-only";
import { adminDb } from "@/lib/db";
import type { Application, Project } from "@/lib/types";
import { APPLICANT_CATEGORIES, INDUSTRIES, PROJECT_STAGES } from "@/lib/constants";

type FundingRow = { amount: number; funded_on: string; is_verified: boolean };
type CommRow = { id: string; project_id: string };

/** Admin dashboard indicators — computed from real records only. */
export async function getAdminAnalytics() {
  const db = adminDb();
  const [apps, projects, funding, commercialization, pilots, programs] = await Promise.all([
    db.from("applications").select("id,status,applicant_category,industry_code,submitted_at,created_at,program_id,is_demo"),
    db.from("projects").select("id,stage,industry_code,applicant_category,program_id"),
    db.from("funding_records").select("amount,funded_on,is_verified"),
    db.from("commercialization_records").select("id,project_id"),
    db.from("partner_projects").select("id,project_type,status").eq("project_type", "pilot"),
    db.from("programs").select("id,title,slug"),
  ]);
  const a = ((apps.data ?? []) as Application[]).filter((x) => x.status !== "draft");
  const p = (projects.data ?? []) as Project[];
  const f = (funding.data ?? []) as FundingRow[];
  const count = (pred: (x: Application) => boolean) => a.filter(pred).length;
  const monthAgo = Date.now() - 30 * 86_400_000;

  const kpi = {
    total: a.length,
    new: count((x) => x.status === "submitted"),
    review: count((x) => ["under_review", "expert_evaluation", "revision_requested"].includes(x.status)),
    approved: count((x) => x.status === "approved"),
    rejected: count((x) => x.status === "rejected"),
    incubation: p.filter((x) => ["incubation", "acceleration"].includes(x.stage)).length,
    research: p.filter((x) => x.applicant_category === "researcher" && !["archived"].includes(x.stage)).length,
    pilot: p.filter((x) => x.stage === "pilot").length + ((pilots.data ?? []) as unknown[]).length,
    funded: new Set(p.filter((x) => x.stage === "funded").map((x) => x.id)).size,
    commercialized: new Set(((commercialization.data ?? []) as CommRow[]).map((c) => c.project_id)).size,
    newLast30: a.filter((x) => new Date(x.submitted_at ?? x.created_at).getTime() >= monthAgo).length,
  };

  const months: { month: string; count: number }[] = [];
  const nowDate = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push({ month: key, count: a.filter((x) => (x.submitted_at ?? x.created_at).startsWith(key)).length });
  }
  const fundingByMonth = months.map((m) => ({ month: m.month, amount: f.filter((x) => x.funded_on?.startsWith(m.month)).reduce((s, x) => s + Number(x.amount), 0) }));
  const byCategory = APPLICANT_CATEGORIES.map((c) => ({ key: c, count: count((x) => x.applicant_category === c) }));
  const byIndustry = INDUSTRIES.map((c) => ({ key: c, count: p.filter((x) => x.industry_code === c).length })).filter((x) => x.count > 0);
  const byStage = PROJECT_STAGES.map((s) => ({ key: s, count: p.filter((x) => x.stage === s).length })).filter((x) => x.count > 0);
  const decided = kpi.approved + kpi.rejected;
  const approvalRate = decided ? Math.round((kpi.approved / decided) * 1000) / 10 : null;
  const programPerf = ((programs.data ?? []) as { id: string; title: Record<string, string>; slug: string }[])
    .map((pr) => ({ key: pr.slug, title: pr.title, applications: a.filter((x) => x.program_id === pr.id).length, projects: p.filter((x) => x.program_id === pr.id).length }))
    .filter((x) => x.applications + x.projects > 0);
  return { kpi, months, fundingByMonth, byCategory, byIndustry, byStage, approvalRate, programPerf };
}
