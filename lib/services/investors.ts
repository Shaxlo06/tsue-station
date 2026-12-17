import "server-only";
import { z } from "zod";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import { can } from "@/lib/auth/permissions";
import type { Investor, Partner, Project, SessionUser } from "@/lib/types";

type Request = { id: string; investor_id: string; project_id: string; request_type: string; message: string | null; status: string; applicant_consent: boolean | null; created_at: string };

async function myInvestor(user: SessionUser) {
  if (!can(user.roles, "investor.request")) throw new ServiceError("validation.forbidden", 403);
  const { data } = await adminDb().from("investors").select("*").eq("profile_id", user.id).maybeSingle();
  if (!data) throw new ServiceError("validation.forbidden", 403);
  return data as Investor;
}

/** Investor workspace: only PUBLIC project fields + the investor's own requests. */
export async function investorWorkspace(user: SessionUser) {
  const investor = await myInvestor(user);
  const db = adminDb();
  const [{ data: projects }, { data: requests }] = await Promise.all([
    db.from("projects").select("id,slug,name,tagline,industry_code,stage,applicant_category").eq("is_published", true).order("published_at", { ascending: false }),
    db.from("investment_requests").select("*").eq("investor_id", investor.id).order("created_at", { ascending: false }),
  ]);
  return { investor, projects: (projects ?? []) as Project[], requests: (requests ?? []) as Request[] };
}

const requestSchema = z.object({ projectId: z.string().uuid(), type: z.enum(["introduction", "meeting", "investment_interest"]), message: z.string().trim().max(2000).optional() });
export async function createInvestmentRequest(user: SessionUser, raw: z.input<typeof requestSchema>) {
  const investor = await myInvestor(user);
  const input = requestSchema.parse(raw);
  const { data: project } = await adminDb().from("projects").select("id,is_published").eq("id", input.projectId).maybeSingle();
  if (!project || !(project as Project).is_published) throw new ServiceError("validation.invalid");
  must(await adminDb().from("investment_requests").insert({ investor_id: investor.id, project_id: input.projectId, request_type: input.type, message: input.message ?? null, status: "pending", applicant_consent: null, created_by: user.id }), "investment request");
  await audit(user.id, "investment.requested", "projects", input.projectId);
}

/** Staff forwards a request to the applicant for consent (nothing is shared before consent). */
export async function forwardInvestmentRequest(actor: SessionUser, requestId: string, decision: "forward" | "decline") {
  if (!can(actor.roles, "projects.manage")) throw new ServiceError("validation.forbidden", 403);
  const db = adminDb();
  const { data } = await db.from("investment_requests").select("*").eq("id", requestId).maybeSingle();
  const req = data as Request | null;
  if (!req || req.status !== "pending") throw new ServiceError("validation.invalid");
  must(await db.from("investment_requests").update({ status: decision === "forward" ? "awaiting_consent" : "declined" }).eq("id", requestId), "forward request");
  if (decision === "forward") {
    const { data: project } = await db.from("projects").select("id,name,owner_id").eq("id", req.project_id).maybeSingle();
    const p = project as Project | null;
    if (p?.owner_id) await db.rpc("enqueue_notification", { p_profile: p.owner_id, p_type: "custom", p_data: {}, p_link: "/dashboard/projects" });
  }
  await audit(actor.id, `investment.${decision}`, "investment_requests", requestId);
}

export async function listConsentRequests(user: SessionUser) {
  const db = adminDb();
  const { data: projects } = await db.from("projects").select("id,name").eq("owner_id", user.id);
  const ids = ((projects ?? []) as Project[]).map((p) => p.id);
  if (!ids.length) return [];
  const { data } = await db.from("investment_requests").select("*").in("project_id", ids).in("status", ["awaiting_consent", "approved", "declined"]);
  const { data: investors } = await db.from("investors").select("id,name").in("id", ((data ?? []) as Request[]).map((r) => r.investor_id));
  return ((data ?? []) as Request[]).map((r) => ({ ...r, project: ((projects ?? []) as Project[]).find((p) => p.id === r.project_id), investor: ((investors ?? []) as Investor[]).find((i) => i.id === r.investor_id) }));
}

export async function respondConsent(user: SessionUser, requestId: string, consent: boolean) {
  const db = adminDb();
  const { data } = await db.from("investment_requests").select("*").eq("id", requestId).maybeSingle();
  const req = data as Request | null;
  if (!req || req.status !== "awaiting_consent") throw new ServiceError("validation.invalid");
  const { data: project } = await db.from("projects").select("id,owner_id").eq("id", req.project_id).maybeSingle();
  if ((project as Project | null)?.owner_id !== user.id) throw new ServiceError("validation.forbidden", 403);
  must(await db.from("investment_requests").update({ status: consent ? "approved" : "declined", applicant_consent: consent, consent_at: new Date().toISOString() }).eq("id", requestId), "consent");
  await audit(user.id, consent ? "investment.consented" : "investment.consent_declined", "investment_requests", requestId);
}

// ------------------------------------------------------------------ partner representatives
async function myPartner(user: SessionUser) {
  if (!can(user.roles, "partner.propose")) throw new ServiceError("validation.forbidden", 403);
  const { data } = await adminDb().from("partners").select("*").eq("profile_id", user.id).maybeSingle();
  if (!data) throw new ServiceError("validation.forbidden", 403);
  return data as Partner;
}

export async function partnerWorkspace(user: SessionUser) {
  const partner = await myPartner(user);
  const { data } = await adminDb().from("partner_projects").select("*").eq("partner_id", partner.id).order("created_at", { ascending: false });
  return { partner, items: (data ?? []) as { id: string; title: string; project_type: string; status: string; description: string | null; created_at: string }[] };
}

const proposalSchema = z.object({ title: z.string().trim().min(3).max(300), type: z.enum(["challenge", "joint", "pilot", "dual_education"]), description: z.string().trim().min(10).max(5000) });
export async function proposeCollaboration(user: SessionUser, raw: z.input<typeof proposalSchema>) {
  const partner = await myPartner(user);
  const input = proposalSchema.parse(raw);
  must(await adminDb().from("partner_projects").insert({ partner_id: partner.id, project_id: null, title: input.title, project_type: input.type, description: input.description, status: "proposed", start_date: null, end_date: null, created_by: user.id }), "proposal");
  await audit(user.id, "partner.proposed", "partners", partner.id);
}
