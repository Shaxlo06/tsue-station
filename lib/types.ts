import type { I18nText } from "@/lib/i18n/messages";
import type { ApplicantCategory, ApplicationStatus, ContentStatus, ProjectStage, Role, SubmissionSource } from "@/lib/constants";

export type Timestamps = { created_at: string; updated_at: string };

export interface Profile extends Timestamps {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  applicant_category: ApplicantCategory | null;
  researcher_subtype: string | null;
  organization_name: string | null;
  faculty: string | null;
  department: string | null;
  position: string | null;
  locale: string | null;
  avatar_url: string | null;
  is_active: boolean;
}

export interface TeamMember {
  name: string;
  role?: string;
  experience?: string;
}

export interface Application extends Timestamps {
  id: string;
  reference_no: string;
  applicant_id: string;
  status: ApplicationStatus;
  applicant_category: ApplicantCategory | null;
  researcher_subtype: string | null;
  program_id: string | null;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  organization: string | null;
  faculty: string | null;
  department: string | null;
  position: string | null;
  category_details: Record<string, string>;
  project_name: string | null;
  project_category: string | null;
  industry_code: string | null;
  summary: string | null;
  problem: string | null;
  solution: string | null;
  target_audience: string | null;
  innovation: string | null;
  current_stage: ProjectStage | null;
  founder_name: string | null;
  team_members: TeamMember[];
  mentor_name: string | null;
  business_model: string | null;
  market_potential: string | null;
  implementation_plan: string | null;
  estimated_budget: number | null;
  requested_funding: number | null;
  expected_impact: string | null;
  required_support: string | null;
  consent_accepted_at: string | null;
  current_step: number;
  submission_source: SubmissionSource;
  external_submission_id: string | null;
  external_account_id: string | null;
  integration_status: string | null;
  submitted_at: string | null;
  revision_comment: string | null;
  final_score: number | null;
  project_id: string | null;
  is_demo: boolean;
}

export interface ApplicationDocument extends Timestamps {
  id: string;
  application_id: string;
  kind: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_by: string;
}

export interface Project extends Timestamps {
  id: string;
  slug: string;
  application_id: string | null;
  owner_id: string | null;
  name: string;
  tagline: string | null;
  description: string | null;
  problem: string | null;
  solution: string | null;
  industry_code: string | null;
  applicant_category: ApplicantCategory | null;
  stage: ProjectStage;
  program_id: string | null;
  technology_direction: string | null;
  logo_url: string | null;
  cover_url: string | null;
  achievements: string[];
  public_team: TeamMember[];
  media_urls: string[];
  website: string | null;
  // Added by 20261230000001_station_platform.sql; absent until that migration is applied.
  short_description?: I18nText;
  full_description?: I18nText;
  supporting_org?: string | null;
  founder?: string | null;
  faculty?: string | null;
  mentor_id?: string | null;
  demo_url?: string | null;
  github_url?: string | null;
  telegram_url?: string | null;
  instagram_url?: string | null;
  app_store_url?: string | null;
  google_play_url?: string | null;
  video_url?: string | null;
  launch_date?: string | null;
  display_order?: number;
  is_archived?: boolean;
  year: number | null;
  is_published: boolean;
  is_featured: boolean;
  published_at: string | null;
  is_demo: boolean;
}

export interface StatusHistory {
  id: string;
  application_id: string | null;
  project_id: string | null;
  kind: "application_status" | "project_stage";
  from_value: string | null;
  to_value: string;
  changed_by: string | null;
  comment: string | null;
  notification_status: string;
  created_at: string;
}

export interface Milestone extends Timestamps {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: "planned" | "in_progress" | "done";
  completed_at: string | null;
}

export interface Program extends Timestamps {
  id: string;
  slug: string;
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  duration: I18nText;
  audience: I18nText;
  cover_url: string | null;
  category: string | null;
  status: ContentStatus;
  publish_at: string | null;
  application_state: "open" | "upcoming" | "closed";
  deadline: string | null;
  sort_order: number;
  is_demo: boolean;
}

export interface Mentor extends Timestamps {
  id: string;
  slug: string;
  profile_id: string | null;
  full_name: string;
  photo_url: string | null;
  position: string | null;
  organization: string | null;
  expertise: string[];
  experience: I18nText;
  languages: string[];
  availability: string | null;
  bio: I18nText;
  status: ContentStatus;
  is_demo: boolean;
}

export interface Investor extends Timestamps {
  id: string;
  slug: string;
  profile_id: string | null;
  name: string;
  investor_type: string | null;
  logo_url: string | null;
  description: I18nText;
  industries: string[];
  stages: string[];
  website: string | null;
  status: ContentStatus;
  is_demo: boolean;
}

export interface Partner extends Timestamps {
  id: string;
  slug: string;
  name: string;
  category: string;
  logo_url: string | null;
  website: string | null;
  description: I18nText;
  status: ContentStatus;
  sort_order: number;
  profile_id: string | null;
  is_demo: boolean;
}

export interface EcosystemOrganization extends Timestamps {
  id: string;
  slug: string;
  name: I18nText;
  short_name: string | null;
  logo_url: string | null;
  website: string | null;
  description: I18nText;
  category: string;
  sort_order: number;
  is_visible: boolean;
  is_confirmed_partner: boolean;
  status: ContentStatus;
  publish_at: string | null;
  is_demo: boolean;
}

export interface EventItem extends Timestamps {
  id: string;
  slug: string;
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  event_type: string;
  cover_url: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  registration_open: boolean;
  capacity: number | null;
  status: ContentStatus;
  publish_at: string | null;
  is_demo: boolean;
}

export interface Competition extends Timestamps {
  id: string;
  slug: string;
  title: I18nText;
  summary: I18nText;
  description: I18nText;
  prize: I18nText;
  rules?: I18nText;
  eligibility?: I18nText;
  categories?: string[];
  registration_starts_at?: string | null;
  application_questions?: I18nText;
  results?: I18nText;
  results_published?: boolean;
  cover_url: string | null;
  registration_deadline: string | null;
  starts_at: string | null;
  ends_at: string | null;
  status: ContentStatus;
  publish_at: string | null;
  is_demo: boolean;
}

export interface NewsItem extends Timestamps {
  id: string;
  slug: string;
  title: I18nText;
  excerpt: I18nText;
  body: I18nText;
  cover_url: string | null;
  category: string | null;
  published_at: string | null;
  status: ContentStatus;
  is_demo: boolean;
}

export interface NotificationRow {
  id: string;
  profile_id: string;
  type: string;
  data: Record<string, string>;
  title: string | null;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface EvaluationCriterion extends Timestamps {
  id: string;
  code: string;
  name: I18nText;
  max_points: number;
  sort_order: number;
  is_active: boolean;
}

export interface Evaluation extends Timestamps {
  id: string;
  application_id: string;
  expert_id: string;
  status: "assigned" | "draft" | "submitted";
  conflict_of_interest: boolean;
  conflict_note: string | null;
  recommendation: "approve" | "revise" | "reject" | null;
  comment: string | null;
  total_score: number | null;
  submitted_at: string | null;
  assigned_by: string | null;
  feedback_visible: boolean;
}

export interface EvaluationScore {
  id: string;
  evaluation_id: string;
  criterion_id: string;
  score: number;
  comment: string | null;
}

export interface MentorAssignment extends Timestamps {
  id: string;
  mentor_id: string;
  project_id: string;
  assigned_by: string | null;
  status: "active" | "completed";
}

export interface MentorshipSession extends Timestamps {
  id: string;
  assignment_id: string;
  scheduled_at: string;
  duration_min: number | null;
  topic: string;
  notes: string | null;
  status: "planned" | "completed" | "cancelled";
  created_by: string | null;
}

export interface MentorshipTask extends Timestamps {
  id: string;
  assignment_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: "open" | "done";
  created_by: string | null;
}

export interface MentorshipMessage {
  id: string;
  assignment_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface SessionUser {
  id: string;
  email: string;
  profile: Profile;
  roles: Role[];
}

export interface CompetitionCriterion {
  id: string;
  competition_id: string;
  name: I18nText;
  max_points: number;
  sort_order: number;
}

export interface CompetitionJuror {
  id: string;
  competition_id: string;
  full_name: string;
  position: string | null;
  sort_order: number;
}

export interface CompetitionApplication extends Timestamps {
  id: string;
  reference_no: string;
  competition_id: string;
  profile_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  team_name: string | null;
  project_name: string;
  category: string | null;
  description: string;
  answers: { q: string; a: string }[];
  status: import("@/lib/constants").CompetitionStatus;
}

export interface CompetitionScore {
  id: string;
  application_id: string;
  criterion_id: string;
  jury_id: string;
  points: number;
}

export interface Category {
  code: string;
  name_uz: string;
  name_en: string;
  name_ru: string;
  sort_order: number;
}
