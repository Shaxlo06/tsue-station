import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import { audit } from "./audit";
import { isMissingSchema } from "./cms";
import { can } from "@/lib/auth/permissions";
import { COMPETITION_STATUSES, type CompetitionStatus } from "@/lib/constants";
import type { Competition, CompetitionApplication, CompetitionCriterion, CompetitionJuror, CompetitionScore, SessionUser } from "@/lib/types";
import type { Locale } from "@/lib/i18n/config";
import { tr } from "@/lib/i18n/messages";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(new Date());

export type RegistrationState = "open" | "upcoming" | "closed";

/** Registration is open only when an administrator has set a deadline that has not passed. */
export function registrationState(c: Pick<Competition, "registration_starts_at" | "registration_deadline">, now = today()): RegistrationState {
  if (!c.registration_deadline) return "upcoming";
  if (c.registration_starts_at && c.registration_starts_at.slice(0, 10) > now) return "upcoming";
  return c.registration_deadline.slice(0, 10) >= now ? "open" : "closed";
}

export function questionsOf(c: Competition, locale: Locale) {
  return tr(c.application_questions, locale).split("\n").map((q) => q.trim()).filter(Boolean).slice(0, 15);
}

const applicationSchema = z.object({
  full_name: z.string().trim().min(2, "validation.required").max(200),
  phone: z.string().trim().min(7, "validation.phone").max(40),
  team_name: z.string().trim().max(200).optional(),
  project_name: z.string().trim().min(2, "validation.required").max(200),
  category: z.string().trim().max(200).optional(),
  description: z.string().trim().min(20, "validation.required").max(5000),
  consent: z.literal("on", { message: "validation.consent" }),
});

export async function submitCompetitionApplication(actor: SessionUser, competitionId: string, form: FormData, locale: Locale) {
  const v = applicationSchema.parse(Object.fromEntries([...form.entries()].filter(([, x]) => typeof x === "string")));
  const db = adminDb();
  const { data } = await db.from("competitions").select("*").eq("id", competitionId).maybeSingle();
  const c = data as Competition | null;
  if (!c || c.status !== "published" || registrationState(c) !== "open") throw new ServiceError("pages.eventRegistrationClosed");
  if (c.categories?.length && !c.categories.includes(v.category ?? "")) throw new ServiceError("validation.checkFields", 400, { category: "validation.required" });
  const answers = questionsOf(c, locale).map((q, i) => ({ q, a: String(form.get(`answer_${i}`) ?? "").trim().slice(0, 3000) }));
  const missing = answers.findIndex((x) => !x.a);
  if (missing >= 0) throw new ServiceError("validation.checkFields", 400, { [`answer_${missing}`]: "validation.required" });
  const res = await db
    .from("competition_applications")
    .insert({
      reference_no: `TC-${today().slice(0, 4)}-${randomBytes(4).toString("hex").toUpperCase()}`,
      competition_id: c.id,
      profile_id: actor.id,
      full_name: v.full_name,
      email: actor.email,
      phone: v.phone,
      team_name: v.team_name || null,
      project_name: v.project_name,
      category: v.category || null,
      description: v.description,
      answers,
      status: "submitted",
    })
    .select("id")
    .single();
  if (res.error?.code === "23505") throw new ServiceError("pages.alreadyApplied");
  const saved = must<{ id: string }>(res, "competition application");
  await audit(actor.id, "competition.applied", "competition_applications", saved.id);
}

export async function listOwnCompetitionApplications(profileId: string) {
  const db = adminDb();
  const { data } = await db.from("competition_applications").select("*").eq("profile_id", profileId).order("created_at", { ascending: false });
  const items = (data ?? []) as CompetitionApplication[];
  if (!items.length) return [];
  const { data: comps } = await db.from("competitions").select("id,slug,title").in("id", items.map((i) => i.competition_id));
  return items.map((i) => ({ ...i, competition: ((comps ?? []) as Pick<Competition, "id" | "slug" | "title">[]).find((c) => c.id === i.competition_id) ?? null }));
}

export async function getOwnCompetitionApplication(profileId: string, competitionId: string) {
  const { data } = await adminDb().from("competition_applications").select("*").eq("profile_id", profileId).eq("competition_id", competitionId).maybeSingle();
  return (data ?? null) as CompetitionApplication | null;
}

/** Mean over jurors of each juror's total. Null until someone has scored the entry. */
export function averageScore(applicationId: string, scores: Pick<CompetitionScore, "application_id" | "jury_id" | "points">[]) {
  const perJuror = new Map<string, number>();
  for (const s of scores) if (s.application_id === applicationId) perJuror.set(s.jury_id, (perJuror.get(s.jury_id) ?? 0) + Number(s.points));
  if (!perJuror.size) return null;
  return Math.round(([...perJuror.values()].reduce((a, b) => a + b, 0) / perJuror.size) * 10) / 10;
}

function assertStaff(actor: SessionUser) {
  if (!can(actor.roles, "content.manage")) throw new ServiceError("validation.forbidden", 403);
}

export async function getCompetitionAdmin(actor: SessionUser, id: string) {
  assertStaff(actor);
  const db = adminDb();
  const { data } = await db.from("competitions").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const [criteria, jury, apps] = await Promise.all([
    db.from("competition_criteria").select("*").eq("competition_id", id).order("sort_order", { ascending: true }),
    db.from("competition_jury").select("*").eq("competition_id", id).order("sort_order", { ascending: true }),
    db.from("competition_applications").select("*").eq("competition_id", id).order("created_at", { ascending: true }),
  ]);
  const applications = (apps.data ?? []) as CompetitionApplication[];
  const { data: scoreRows } = applications.length ? await db.from("competition_scores").select("*").in("application_id", applications.map((a) => a.id)) : { data: [] };
  const scores = (scoreRows ?? []) as CompetitionScore[];
  return {
    competition: data as Competition,
    criteria: (criteria.data ?? []) as CompetitionCriterion[],
    jury: (jury.data ?? []) as CompetitionJuror[],
    applications: applications.map((a) => ({ ...a, score: averageScore(a.id, scores) })),
    scores,
    schemaReady: !isMissingSchema(apps.error?.code),
  };
}

export async function setCompetitionApplicationStatus(actor: SessionUser, applicationId: string, status: string) {
  assertStaff(actor);
  if (!COMPETITION_STATUSES.includes(status as CompetitionStatus)) throw new ServiceError("validation.invalid");
  const res = await adminDb().from("competition_applications").update({ status }).eq("id", applicationId).select("id").single();
  must(res, "competition application status");
  await audit(actor.id, "competition.status_changed", "competition_applications", applicationId, { to: status });
}

/** Saves one juror's points for one entry; an empty input removes the score. */
export async function saveScores(actor: SessionUser, applicationId: string, form: FormData) {
  assertStaff(actor);
  const db = adminDb();
  const juryId = String(form.get("jury_id") ?? "");
  const { data } = await db.from("competition_applications").select("id,competition_id").eq("id", applicationId).maybeSingle();
  const app = data as { id: string; competition_id: string } | null;
  if (!app) throw new ServiceError("validation.invalid", 404);
  const [{ data: juror }, { data: criteria }] = await Promise.all([
    db.from("competition_jury").select("id").eq("id", juryId).eq("competition_id", app.competition_id).maybeSingle(),
    db.from("competition_criteria").select("*").eq("competition_id", app.competition_id),
  ]);
  if (!juror) throw new ServiceError("validation.checkFields", 400, { jury_id: "validation.required" });
  const rows: Omit<CompetitionScore, "id">[] = [];
  const cleared: string[] = [];
  const errors: Record<string, string> = {};
  for (const c of (criteria ?? []) as CompetitionCriterion[]) {
    const raw = String(form.get(`c_${c.id}`) ?? "").trim().replace(",", ".");
    if (!raw) { cleared.push(c.id); continue; }
    const points = Number(raw);
    if (!Number.isFinite(points) || points < 0 || points > c.max_points) errors[`c_${c.id}`] = "validation.number";
    else rows.push({ application_id: app.id, criterion_id: c.id, jury_id: juryId, points });
  }
  if (Object.keys(errors).length) throw new ServiceError("validation.checkFields", 400, errors);
  if (cleared.length) must(await db.from("competition_scores").delete().eq("application_id", app.id).eq("jury_id", juryId).in("criterion_id", cleared), "clear scores");
  if (rows.length) must(await db.from("competition_scores").upsert(rows, { onConflict: "application_id,criterion_id,jury_id" }), "save scores");
  await audit(actor.id, "competition.scored", "competition_applications", app.id, { jury: juryId });
}
