import { z } from "zod";
import { APPLICANT_CATEGORIES, INDUSTRIES, PROJECT_CATEGORIES, PROJECT_STAGES, RESEARCHER_SUBTYPES, DEGREE_LEVELS } from "@/lib/constants";

/**
 * Shared application validation — used by the web form (client + server) and by the future
 * Telegram integration endpoint. Error messages are i18n keys.
 */
const text = (max: number) => z.string().trim().max(max, "validation.invalid");
const opt = (max: number) => text(max).optional().or(z.literal("")).transform((v) => (v ? v : undefined));
const money = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : typeof v === "string" ? Number(v.replace(/\s/g, "")) : v),
  z.number({ message: "validation.number" }).nonnegative("validation.number").max(1e15, "validation.number").optional(),
);

export const categoryDetailsSchema = z
  .object({
    degreeLevel: z.enum(DEGREE_LEVELS).optional().or(z.literal("")),
    academicYear: opt(10),
    group: opt(40),
    professionalField: opt(200),
    specialtyCode: opt(40),
    researchField: opt(300),
    dissertationTopic: opt(500),
    scientificDevelopment: opt(3000),
    patentInfo: opt(1000),
    commercializationPotential: opt(3000),
    orgName: opt(300),
    orgType: opt(100),
    representative: opt(200),
    orgIndustry: opt(200),
    proposedCollaboration: opt(3000),
    dualEducation: opt(3000),
  })
  .partial();

export const teamMemberSchema = z.object({
  name: text(200).min(1, "validation.required"),
  role: opt(200),
  experience: opt(1000),
});

const baseShape = {
  applicant_category: z.enum(APPLICANT_CATEGORIES, { message: "validation.required" }),
  researcher_subtype: z.enum(RESEARCHER_SUBTYPES).optional().or(z.literal("")).transform((v) => v || undefined),
  full_name: text(200),
  phone: text(40),
  email: text(200),
  organization: opt(300),
  faculty: opt(300),
  department: opt(300),
  position: opt(300),
  details: categoryDetailsSchema.default({}),
  project_name: text(200),
  project_category: z.enum(PROJECT_CATEGORIES).optional().or(z.literal("")).transform((v) => v || undefined),
  industry_code: z.enum(INDUSTRIES).optional().or(z.literal("")).transform((v) => v || undefined),
  summary: text(1000),
  problem: text(5000),
  solution: text(5000),
  target_audience: opt(2000),
  innovation: opt(5000),
  current_stage: z.enum(PROJECT_STAGES).optional().or(z.literal("")).transform((v) => v || undefined),
  program_id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || undefined),
  founder_name: opt(200),
  team_members: z.array(teamMemberSchema).max(20).default([]),
  mentor_name: opt(200),
  business_model: opt(5000),
  market_potential: opt(5000),
  implementation_plan: opt(5000),
  estimated_budget: money,
  requested_funding: money,
  expected_impact: opt(5000),
  required_support: opt(3000),
  consent: z.boolean().optional(),
};

/** Draft: everything optional, only shape/length validated. */
export const applicationDraftSchema = z.object(baseShape).partial().extend({
  current_step: z.number().int().min(1).max(6).optional(),
});
export type ApplicationDraftInput = z.input<typeof applicationDraftSchema>;
export type ApplicationDraft = z.output<typeof applicationDraftSchema>;

const PHONE = /^\+?[0-9\s()-]{7,20}$/;

/** Submission: required fields + category-specific rules. */
export const applicationSubmitSchema = z
  .object({
    ...baseShape,
    full_name: text(200).min(3, "validation.required"),
    phone: text(40).regex(PHONE, "validation.phone"),
    email: text(200).email("validation.email"),
    project_name: text(200).min(2, "validation.required"),
    project_category: z.enum(PROJECT_CATEGORIES, { message: "validation.required" }),
    industry_code: z.enum(INDUSTRIES, { message: "validation.required" }),
    summary: text(1000).min(20, "validation.required"),
    problem: text(5000).min(20, "validation.required"),
    solution: text(5000).min(20, "validation.required"),
    current_stage: z.enum(PROJECT_STAGES, { message: "validation.required" }),
    consent: z.literal(true, { message: "validation.consent" }),
  })
  .superRefine((v, ctx) => {
    const need = (path: string, ok: unknown) => {
      if (!ok) ctx.addIssue({ code: "custom", path: path.split("."), message: "validation.required" });
    };
    switch (v.applicant_category) {
      case "student":
        need("faculty", v.faculty);
        need("details.degreeLevel", v.details?.degreeLevel);
        need("details.academicYear", v.details?.academicYear);
        break;
      case "staff":
        need("department", v.department);
        need("position", v.position);
        break;
      case "researcher":
        need("researcher_subtype", v.researcher_subtype);
        need("details.researchField", v.details?.researchField);
        need("details.scientificDevelopment", v.details?.scientificDevelopment);
        break;
      case "partner":
        need("details.orgName", v.details?.orgName);
        need("details.representative", v.details?.representative);
        need("details.proposedCollaboration", v.details?.proposedCollaboration);
        break;
    }
  });
export type ApplicationSubmitInput = z.input<typeof applicationSubmitSchema>;
export type ApplicationSubmit = z.output<typeof applicationSubmitSchema>;

/** Map validated form values to `applications` columns. */
export function toApplicationColumns(v: Partial<Omit<ApplicationSubmit, "consent">> & { details?: Record<string, unknown>; consent?: boolean }) {
  const cols: Record<string, unknown> = {
    applicant_category: v.applicant_category ?? null,
    researcher_subtype: v.applicant_category === "researcher" ? (v.researcher_subtype ?? null) : null,
    full_name: v.full_name ?? null,
    phone: v.phone ?? null,
    email: v.email ?? null,
    organization: v.organization ?? null,
    faculty: v.faculty ?? null,
    department: v.department ?? null,
    position: v.position ?? null,
    category_details: Object.fromEntries(Object.entries(v.details ?? {}).filter(([, val]) => val !== undefined && val !== "")),
    project_name: v.project_name ?? null,
    project_category: v.project_category ?? null,
    industry_code: v.industry_code ?? null,
    summary: v.summary ?? null,
    problem: v.problem ?? null,
    solution: v.solution ?? null,
    target_audience: v.target_audience ?? null,
    innovation: v.innovation ?? null,
    current_stage: v.current_stage ?? null,
    program_id: v.program_id ?? null,
    founder_name: v.founder_name ?? null,
    team_members: v.team_members ?? [],
    mentor_name: v.mentor_name ?? null,
    business_model: v.business_model ?? null,
    market_potential: v.market_potential ?? null,
    implementation_plan: v.implementation_plan ?? null,
    estimated_budget: v.estimated_budget ?? null,
    requested_funding: v.requested_funding ?? null,
    expected_impact: v.expected_impact ?? null,
    required_support: v.required_support ?? null,
  };
  return cols;
}

/** Reverse mapping used to prefill the form from a stored application. */
export function fromApplicationRow(row: Record<string, unknown>) {
  const s = (k: string) => (row[k] === null || row[k] === undefined ? "" : String(row[k]));
  return {
    applicant_category: s("applicant_category"),
    researcher_subtype: s("researcher_subtype"),
    full_name: s("full_name"),
    phone: s("phone"),
    email: s("email"),
    organization: s("organization"),
    faculty: s("faculty"),
    department: s("department"),
    position: s("position"),
    details: (row.category_details ?? {}) as Record<string, string>,
    project_name: s("project_name"),
    project_category: s("project_category"),
    industry_code: s("industry_code"),
    summary: s("summary"),
    problem: s("problem"),
    solution: s("solution"),
    target_audience: s("target_audience"),
    innovation: s("innovation"),
    current_stage: s("current_stage"),
    program_id: s("program_id"),
    founder_name: s("founder_name"),
    team_members: ((row.team_members ?? []) as { name: string; role?: string; experience?: string }[]).map((m) => ({ name: m.name ?? "", role: m.role ?? "", experience: m.experience ?? "" })),
    mentor_name: s("mentor_name"),
    business_model: s("business_model"),
    market_potential: s("market_potential"),
    implementation_plan: s("implementation_plan"),
    estimated_budget: s("estimated_budget"),
    requested_funding: s("requested_funding"),
    expected_impact: s("expected_impact"),
    required_support: s("required_support"),
    consent: Boolean(row.consent_accepted_at),
  };
}
export type ApplicationFormValues = ReturnType<typeof fromApplicationRow>;

/** Blank form state for a new application. */
export const EMPTY_APPLICATION: ApplicationFormValues = {
  applicant_category: "",
  researcher_subtype: "",
  full_name: "",
  phone: "",
  email: "",
  organization: "",
  faculty: "",
  department: "",
  position: "",
  details: {},
  project_name: "",
  project_category: "",
  industry_code: "",
  summary: "",
  problem: "",
  solution: "",
  target_audience: "",
  innovation: "",
  current_stage: "",
  program_id: "",
  founder_name: "",
  team_members: [],
  mentor_name: "",
  business_model: "",
  market_potential: "",
  implementation_plan: "",
  estimated_budget: "",
  requested_funding: "",
  expected_impact: "",
  required_support: "",
  consent: false,
};
