/** Canonical codes. Labels live in messages/*.json; DB reference tables use the same codes. */
export const APPLICANT_CATEGORIES = ["student", "staff", "researcher", "partner"] as const;
export type ApplicantCategory = (typeof APPLICANT_CATEGORIES)[number];

export const RESEARCHER_SUBTYPES = ["intern_researcher", "basic_doctoral_phd", "doctoral_dsc", "independent_phd", "independent_dsc", "other"] as const;
export type ResearcherSubtype = (typeof RESEARCHER_SUBTYPES)[number];

export const INDUSTRIES = ["ai", "fintech", "edtech", "logistics", "ecommerce", "cybersecurity", "healthtech", "greentech", "digital_economy", "saas", "data_analytics", "other"] as const;
export type Industry = (typeof INDUSTRIES)[number];

export const APPLICATION_STATUSES = ["draft", "submitted", "under_review", "revision_requested", "expert_evaluation", "approved", "rejected", "withdrawn"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const PROJECT_STAGES = ["idea", "concept", "prototype", "mvp", "incubation", "acceleration", "pilot", "active", "investment_readiness", "funded", "commercialization", "completed", "archived"] as const;
export type ProjectStage = (typeof PROJECT_STAGES)[number];

export const ROLES = ["super_admin", "admin", "incubation_manager", "expert", "mentor", "investor", "partner_representative", "applicant"] as const;
export type Role = (typeof ROLES)[number];
export const PRIVILEGED_ROLES: Role[] = ["super_admin", "admin", "incubation_manager"];

export const CONTENT_STATUSES = ["draft", "published", "scheduled", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const PROGRAM_APPLICATION_STATES = ["open", "upcoming", "closed"] as const;

export const EVENT_TYPES = ["startup_weekend", "hackathon", "demo_day", "masterclass", "seminar", "investor_meeting", "startup_competition", "research_expo"] as const;

export const PARTNER_CATEGORIES = ["government", "bank", "it_company", "investment", "international_university", "research_institute", "industry"] as const;

export const PROJECT_CATEGORIES = ["startup", "business_idea", "digital_product", "research_development", "educational_solution", "social_innovation", "industry_challenge", "other"] as const;

export const DEGREE_LEVELS = ["bachelor", "master", "phd"] as const;

export const DOCUMENT_KINDS = ["pitch_deck", "business_plan", "logo", "prototype_image", "supporting", "patent"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const SUBMISSION_SOURCES = ["web", "telegram", "admin"] as const;
export type SubmissionSource = (typeof SUBMISSION_SOURCES)[number];

export const ALLOWED_UPLOAD_TYPES: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const COMPETITION_STATUSES = ["submitted", "under_review", "shortlisted", "winner", "rejected", "withdrawn"] as const;
export type CompetitionStatus = (typeof COMPETITION_STATUSES)[number];

/** Homepage "opportunities": each is shown as available, planned, or hidden (Admin → Site content). */
/** Editable extra links in the site footer (admin → site content). */
export const FOOTER_LINK_SLOTS = 6;

export const OPPORTUNITIES = ["mentorship", "technology", "business", "workspace", "networking", "investment"] as const;
export type Opportunity = (typeof OPPORTUNITIES)[number];
export type OpportunityState = "available" | "planned" | "hidden";

/** Optional public links of a startup, in display order. */
export const STARTUP_LINKS = ["website", "demo_url", "github_url", "telegram_url", "instagram_url", "app_store_url", "google_play_url", "video_url"] as const;

/** Stream colors (soft backgrounds) — section 9 */
export const STREAM_STYLES: Record<ApplicantCategory, { bg: string; dot: string }> = {
  student: { bg: "bg-tint", dot: "bg-brand" },
  staff: { bg: "bg-lavender", dot: "bg-[#6b4fa3]" },
  researcher: { bg: "bg-amber-soft", dot: "bg-[#a86b00]" },
  partner: { bg: "bg-sky-soft", dot: "bg-[#2a6bb0]" },
};
