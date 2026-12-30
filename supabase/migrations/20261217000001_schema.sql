-- TSUE STATION — core schema
-- Public content and confidential application records are kept in separate tables.
-- All PKs are UUIDs (reference/lookup tables use stable text codes).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- reference data
create table if not exists public.roles (
  code text primary key,
  name_uz text not null,
  name_en text not null,
  name_ru text not null,
  is_privileged boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.applicant_categories (
  code text primary key,
  name_uz text not null,
  name_en text not null,
  name_ru text not null,
  sort_order int not null default 0
);

create table if not exists public.researcher_subtypes (
  code text primary key,
  name_uz text not null,
  name_en text not null,
  name_ru text not null,
  sort_order int not null default 0
);

create table if not exists public.industries (
  code text primary key,
  name_uz text not null,
  name_en text not null,
  name_ru text not null,
  sort_order int not null default 0
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  org_type text,
  website text,
  is_university boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faculties (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  name jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid references public.faculties(id) on delete set null,
  name jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- identity
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  applicant_category text references public.applicant_categories(code),
  researcher_subtype text references public.researcher_subtypes(code),
  organization_name text,
  organization_id uuid references public.organizations(id) on delete set null,
  faculty text,
  department text,
  position text,
  locale text not null default 'uz' check (locale in ('uz','en','ru')),
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_email_idx on public.profiles (lower(email));

-- Applicant categories (above) and system roles (below) are separate concepts.
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_code text not null references public.roles(code),
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (profile_id, role_code)
);
create index if not exists user_roles_profile_idx on public.user_roles (profile_id);

-- ---------------------------------------------------------------- programs
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null default '{}'::jsonb,
  summary jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  duration jsonb not null default '{}'::jsonb,
  audience jsonb not null default '{}'::jsonb,
  cover_url text,
  category text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  application_state text not null default 'upcoming' check (application_state in ('open','upcoming','closed')),
  deadline date,
  sort_order int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists programs_status_idx on public.programs (status, sort_order);

-- ---------------------------------------------------------------- applications (confidential)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  reference_no text not null unique,
  applicant_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','revision_requested','expert_evaluation','approved','rejected','withdrawn')),
  applicant_category text references public.applicant_categories(code),
  researcher_subtype text references public.researcher_subtypes(code),
  program_id uuid references public.programs(id) on delete set null,
  -- step 1: applicant
  full_name text,
  phone text,
  email text,
  organization text,
  faculty text,
  department text,
  position text,
  category_details jsonb not null default '{}'::jsonb,
  -- step 2: project
  project_name text,
  project_category text,
  industry_code text references public.industries(code),
  summary text,
  problem text,
  solution text,
  target_audience text,
  innovation text,
  current_stage text,
  -- step 3: team
  founder_name text,
  team_members jsonb not null default '[]'::jsonb,
  mentor_name text,
  -- step 4: business
  business_model text,
  market_potential text,
  implementation_plan text,
  estimated_budget numeric(18,2) check (estimated_budget is null or estimated_budget >= 0),
  requested_funding numeric(18,2) check (requested_funding is null or requested_funding >= 0),
  expected_impact text,
  required_support text,
  -- step 6
  consent_accepted_at timestamptz,
  current_step int not null default 1 check (current_step between 1 and 6),
  -- integration-ready fields (Phase 2: Telegram)
  submission_source text not null default 'web' check (submission_source in ('web','telegram','admin')),
  external_submission_id text,
  external_account_id uuid,
  integration_status text,
  submitted_at timestamptz,
  -- workflow
  revision_comment text,
  final_score numeric(5,2),
  project_id uuid,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (submission_source, external_submission_id)
);
create index if not exists applications_applicant_idx on public.applications (applicant_id);
create index if not exists applications_status_idx on public.applications (status);
create index if not exists applications_category_idx on public.applications (applicant_category);
create index if not exists applications_industry_idx on public.applications (industry_code);
create index if not exists applications_submitted_idx on public.applications (submitted_at desc);
create index if not exists applications_source_idx on public.applications (submission_source);
create index if not exists applications_program_idx on public.applications (program_id);
create index if not exists applications_search_idx on public.applications using gin (to_tsvector('simple', coalesce(project_name,'') || ' ' || coalesce(summary,'')));

create table if not exists public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  kind text not null check (kind in ('pitch_deck','business_plan','logo','prototype_image','supporting','patent')),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists application_documents_app_idx on public.application_documents (application_id);

create table if not exists public.program_applications (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, application_id)
);

-- ---------------------------------------------------------------- projects (public showcase + lifecycle)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  application_id uuid unique references public.applications(id) on delete set null,
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  tagline text,
  description text,
  problem text,
  solution text,
  industry_code text references public.industries(code),
  applicant_category text references public.applicant_categories(code),
  stage text not null default 'idea' check (stage in ('idea','concept','prototype','mvp','incubation','acceleration','pilot','investment_readiness','funded','commercialization','completed','archived')),
  program_id uuid references public.programs(id) on delete set null,
  technology_direction text,
  logo_url text,
  cover_url text,
  achievements jsonb not null default '[]'::jsonb,
  public_team jsonb not null default '[]'::jsonb,
  media_urls jsonb not null default '[]'::jsonb,
  website text,
  year int,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  published_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.applications drop constraint if exists applications_project_fk;
alter table public.applications add constraint applications_project_fk foreign key (project_id) references public.projects(id) on delete set null;
create index if not exists projects_published_idx on public.projects (is_published, published_at desc);
create index if not exists projects_category_idx on public.projects (applicant_category);
create index if not exists projects_industry_idx on public.projects (industry_code);
create index if not exists projects_stage_idx on public.projects (stage);
create index if not exists projects_program_idx on public.projects (program_id);
create index if not exists projects_owner_idx on public.projects (owner_id);
create index if not exists projects_search_idx on public.projects using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(tagline,'') || ' ' || coalesce(description,'')));

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  role text,
  experience text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_members_project_idx on public.project_members (project_id);

create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  is_public boolean not null default false,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_documents_project_idx on public.project_documents (project_id);

create table if not exists public.project_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.applications(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  kind text not null check (kind in ('application_status','project_stage')),
  from_value text,
  to_value text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  comment text,
  notification_status text not null default 'pending' check (notification_status in ('pending','queued','sent','skipped','failed')),
  created_at timestamptz not null default now(),
  check (application_id is not null or project_id is not null)
);
create index if not exists status_history_app_idx on public.project_status_history (application_id, created_at);
create index if not exists status_history_project_idx on public.project_status_history (project_id, created_at);

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  status text not null default 'planned' check (status in ('planned','in_progress','done')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists milestones_project_idx on public.project_milestones (project_id, due_date);

-- ---------------------------------------------------------------- expert evaluation
create table if not exists public.experts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  expertise text[] not null default '{}',
  bio text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evaluation_criteria (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name jsonb not null default '{}'::jsonb,
  max_points int not null check (max_points > 0 and max_points <= 100),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  expert_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'assigned' check (status in ('assigned','draft','submitted')),
  conflict_of_interest boolean not null default false,
  conflict_note text,
  recommendation text check (recommendation in ('approve','revise','reject')),
  comment text,
  total_score numeric(5,2),
  submitted_at timestamptz,
  assigned_by uuid references public.profiles(id) on delete set null,
  feedback_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (application_id, expert_id)
);
create index if not exists evaluations_expert_idx on public.evaluations (expert_id, status);

create table if not exists public.evaluation_scores (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations(id) on delete cascade,
  criterion_id uuid not null references public.evaluation_criteria(id) on delete restrict,
  score numeric(5,2) not null check (score >= 0),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (evaluation_id, criterion_id)
);

-- ---------------------------------------------------------------- mentorship
create table if not exists public.mentors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  photo_url text,
  position text,
  organization text,
  expertise text[] not null default '{}',
  experience jsonb not null default '{}'::jsonb,
  languages text[] not null default '{}',
  availability text,
  bio jsonb not null default '{}'::jsonb,
  -- private contact details: never granted to anon (see RLS migration)
  email text,
  phone text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mentors_status_idx on public.mentors (status);

create table if not exists public.mentor_assignments (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentors(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  status text not null default 'active' check (status in ('active','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (mentor_id, project_id)
);
create index if not exists mentor_assignments_project_idx on public.mentor_assignments (project_id);

create table if not exists public.mentorship_sessions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.mentor_assignments(id) on delete cascade,
  scheduled_at timestamptz not null,
  duration_min int,
  topic text not null,
  notes text,
  status text not null default 'planned' check (status in ('planned','completed','cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mentorship_sessions_assignment_idx on public.mentorship_sessions (assignment_id, scheduled_at);

create table if not exists public.mentorship_tasks (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.mentor_assignments(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  status text not null default 'open' check (status in ('open','done')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mentorship_tasks_assignment_idx on public.mentorship_tasks (assignment_id);

create table if not exists public.mentorship_messages (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.mentor_assignments(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mentorship_messages_assignment_idx on public.mentorship_messages (assignment_id, created_at);

-- ---------------------------------------------------------------- investors & partners
create table if not exists public.investors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  investor_type text,
  logo_url text,
  description jsonb not null default '{}'::jsonb,
  industries text[] not null default '{}',
  stages text[] not null default '{}',
  website text,
  contact_email text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.investment_requests (
  id uuid primary key default gen_random_uuid(),
  investor_id uuid not null references public.investors(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  request_type text not null check (request_type in ('introduction','meeting','investment_interest')),
  message text,
  status text not null default 'pending' check (status in ('pending','awaiting_consent','approved','declined')),
  applicant_consent boolean,
  consent_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists investment_requests_project_idx on public.investment_requests (project_id);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  category text not null check (category in ('government','bank','it_company','investment','international_university','research_institute','industry')),
  logo_url text,
  website text,
  description jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  sort_order int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partners_status_idx on public.partners (status, sort_order);

create table if not exists public.partner_projects (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid references public.partners(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  project_type text not null check (project_type in ('challenge','joint','pilot','dual_education')),
  description text,
  status text not null default 'proposed' check (status in ('proposed','active','completed','cancelled')),
  start_date date,
  end_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partner_projects_type_idx on public.partner_projects (project_type, status);

create table if not exists public.funding_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  investor_id uuid references public.investors(id) on delete set null,
  source text not null,
  funding_type text not null check (funding_type in ('grant','investment','loan','prize','other')),
  amount numeric(18,2) not null check (amount >= 0),
  currency text not null default 'UZS',
  funded_on date not null,
  is_verified boolean not null default false,
  is_public boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists funding_records_project_idx on public.funding_records (project_id, funded_on);

create table if not exists public.commercialization_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  record_type text not null check (record_type in ('license','patent','sale','spin_off','implementation')),
  title text not null,
  description text,
  recorded_on date not null,
  revenue numeric(18,2),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists commercialization_project_idx on public.commercialization_records (project_id);

-- ---------------------------------------------------------------- public content
create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null default '{}'::jsonb,
  summary jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  prize jsonb not null default '{}'::jsonb,
  cover_url text,
  registration_deadline date,
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null default '{}'::jsonb,
  summary jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  event_type text not null check (event_type in ('startup_weekend','hackathon','demo_day','masterclass','seminar','investor_meeting','startup_competition','research_expo')),
  cover_url text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  registration_open boolean not null default false,
  capacity int check (capacity is null or capacity > 0),
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists events_status_date_idx on public.events (status, starts_at);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, email)
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null default '{}'::jsonb,
  excerpt jsonb not null default '{}'::jsonb,
  body jsonb not null default '{}'::jsonb,
  cover_url text,
  category text,
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists news_status_date_idx on public.news (status, published_at desc);

-- ---------------------------------------------------------------- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  data jsonb not null default '{}'::jsonb,
  title text,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notifications_profile_idx on public.notifications (profile_id, read_at, created_at desc);

-- Delivery queue for external channels (Phase 2: Telegram). Processed by /api/notifications/dispatch.
create table if not exists public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid references public.notifications(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('telegram','email')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','sent','failed','skipped')),
  attempts int not null default 0,
  last_error text,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists outbox_pending_idx on public.notification_outbox (status, next_attempt_at);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  locale text not null default 'uz',
  consent_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- CMS & settings
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  content jsonb not null default '{}'::jsonb,
  status text not null default 'published' check (status in ('draft','published','scheduled','archived')),
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null check (char_length(message) <= 5000),
  status text not null default 'new' check (status in ('new','read','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_entity_idx on public.audit_logs (entity, entity_id);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------- integrations (Phase 2 ready)
create table if not exists public.external_accounts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('telegram')),
  provider_user_id text not null,
  provider_chat_id text,
  provider_username text, -- informational only, never an identity proof
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_user_id),
  unique (provider, profile_id)
);
alter table public.applications drop constraint if exists applications_external_account_fk;
alter table public.applications add constraint applications_external_account_fk foreign key (external_account_id) references public.external_accounts(id) on delete set null;

-- One-time codes the web user shows to the bot to prove account ownership.
create table if not exists public.account_link_codes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'telegram',
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_settings (
  provider text primary key,
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb, -- non-secret configuration only; tokens live in env vars
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integration_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  direction text not null check (direction in ('inbound','outbound')),
  event_type text not null,
  idempotency_key text,
  status text not null default 'received' check (status in ('received','processed','rejected','failed','duplicate')),
  payload_hash text,
  error text,
  related_application_id uuid references public.applications(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, idempotency_key)
);
create index if not exists integration_events_created_idx on public.integration_events (provider, created_at desc);

-- ---------------------------------------------------------------- updated_at triggers
do $$
declare t text;
begin
  for t in select unnest(array[
    'organizations','faculties','departments','profiles','programs','applications','application_documents','program_applications',
    'projects','project_members','project_documents','project_milestones','experts','evaluation_criteria','evaluations',
    'evaluation_scores','mentors','mentor_assignments','mentorship_sessions','mentorship_tasks','mentorship_messages','investors',
    'investment_requests','partners','partner_projects','funding_records','commercialization_records','competitions','events',
    'event_registrations','news','notifications','notification_outbox','newsletter_subscribers','site_settings','content_sections',
    'contact_messages','external_accounts','account_link_codes','integration_settings','integration_events'])
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
  end loop;
end $$;
