-- TSUE STATION — startup showcase fields, category management, competition module.
-- Additive and backward compatible: no table or column is dropped, no existing row is changed.

-- ---------------------------------------------------------------- helpers
create or replace function public.is_http_url(v text) returns boolean
language sql immutable as $$ select v is null or (v ~* '^https?://[^\s]+$' and length(v) <= 500) $$;

-- ---------------------------------------------------------------- startup categories
-- public.industries is the startup category table; the uuid lets the admin CRUD address rows.
alter table public.industries add column if not exists id uuid not null default gen_random_uuid();
create unique index if not exists industries_id_key on public.industries (id);

-- ---------------------------------------------------------------- startups (public.projects)
alter table public.projects
  add column if not exists short_description jsonb not null default '{}'::jsonb,
  add column if not exists full_description jsonb not null default '{}'::jsonb,
  add column if not exists supporting_org text,
  add column if not exists founder text,
  add column if not exists faculty text,
  add column if not exists mentor_id uuid references public.mentors(id) on delete set null,
  add column if not exists demo_url text,
  add column if not exists github_url text,
  add column if not exists telegram_url text,
  add column if not exists instagram_url text,
  add column if not exists app_store_url text,
  add column if not exists google_play_url text,
  add column if not exists video_url text,
  add column if not exists launch_date date,
  add column if not exists display_order int not null default 100,
  add column if not exists is_archived boolean not null default false;

alter table public.projects drop constraint if exists projects_links_http;
alter table public.projects add constraint projects_links_http check (
  public.is_http_url(demo_url) and public.is_http_url(github_url) and public.is_http_url(telegram_url)
  and public.is_http_url(instagram_url) and public.is_http_url(app_store_url)
  and public.is_http_url(google_play_url) and public.is_http_url(video_url)
);
-- "active" (Active startup) joins the existing stages; the new check is a superset of the old one.
alter table public.projects drop constraint if exists projects_stage_check;
alter table public.projects add constraint projects_stage_check check (stage in ('idea','concept','prototype','mvp','incubation','acceleration','pilot','active','investment_readiness','funded','commercialization','completed','archived'));

create index if not exists projects_order_idx on public.projects (is_published, display_order, published_at desc);
create index if not exists projects_mentor_idx on public.projects (mentor_id);

-- Draft / published / archived stay consistent whichever code path writes the row.
create or replace function public.projects_publication_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.is_published then
    new.is_archived := false;
    new.published_at := coalesce(new.published_at, now());
  else
    new.is_featured := false;
  end if;
  return new;
end $$;
drop trigger if exists projects_publication_guard on public.projects;
create trigger projects_publication_guard before insert or update on public.projects
  for each row execute function public.projects_publication_guard();

-- ---------------------------------------------------------------- programs
alter table public.programs add column if not exists completed_at date;

-- ---------------------------------------------------------------- competitions
alter table public.competitions
  add column if not exists rules jsonb not null default '{}'::jsonb,
  add column if not exists eligibility jsonb not null default '{}'::jsonb,
  add column if not exists categories text[] not null default '{}',
  add column if not exists registration_starts_at date,
  add column if not exists application_questions jsonb not null default '{}'::jsonb,
  add column if not exists results jsonb not null default '{}'::jsonb,
  add column if not exists results_published boolean not null default false;

create table if not exists public.competition_criteria (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  name jsonb not null default '{}'::jsonb,
  max_points int not null default 10 check (max_points between 1 and 100),
  sort_order int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists competition_criteria_competition_idx on public.competition_criteria (competition_id, sort_order);

create table if not exists public.competition_jury (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  full_name text not null,
  position text,
  sort_order int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists competition_jury_competition_idx on public.competition_jury (competition_id, sort_order);

create table if not exists public.competition_applications (
  id uuid primary key default gen_random_uuid(),
  reference_no text not null unique,
  competition_id uuid not null references public.competitions(id) on delete restrict,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  team_name text,
  project_name text not null,
  category text,
  description text not null check (char_length(description) <= 5000),
  answers jsonb not null default '[]'::jsonb,
  status text not null default 'submitted' check (status in ('submitted','under_review','shortlisted','winner','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (competition_id, profile_id)
);
create index if not exists competition_applications_profile_idx on public.competition_applications (profile_id);

create table if not exists public.competition_scores (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.competition_applications(id) on delete cascade,
  criterion_id uuid not null references public.competition_criteria(id) on delete cascade,
  jury_id uuid not null references public.competition_jury(id) on delete cascade,
  points numeric(5,1) not null check (points >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (application_id, criterion_id, jury_id)
);
create index if not exists competition_scores_criterion_idx on public.competition_scores (criterion_id);
create index if not exists competition_scores_jury_idx on public.competition_scores (jury_id);

create or replace function public.competition_scores_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare c public.competition_criteria; a_comp uuid; j_comp uuid;
begin
  select * into c from public.competition_criteria where id = new.criterion_id;
  select competition_id into a_comp from public.competition_applications where id = new.application_id;
  select competition_id into j_comp from public.competition_jury where id = new.jury_id;
  if a_comp is distinct from c.competition_id or j_comp is distinct from c.competition_id then
    raise exception 'score references different competitions' using errcode = '23514';
  end if;
  if new.points > c.max_points then
    raise exception 'points exceed the criterion maximum' using errcode = '23514';
  end if;
  return new;
end $$;
drop trigger if exists competition_scores_check on public.competition_scores;
create trigger competition_scores_check before insert or update on public.competition_scores
  for each row execute function public.competition_scores_check();

do $$
declare t text;
begin
  foreach t in array array['competition_criteria','competition_jury','competition_applications','competition_scores'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "staff manage" on public.%I', t);
    execute format('create policy "staff manage" on public.%I for all using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

create or replace function public.is_visible_competition(p_competition uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.competitions c where c.id = p_competition and public.is_content_visible(c.status, c.publish_at));
$$;
drop policy if exists "public read" on public.competition_criteria;
create policy "public read" on public.competition_criteria for select using (public.is_visible_competition(competition_id));
drop policy if exists "public read" on public.competition_jury;
create policy "public read" on public.competition_jury for select using (public.is_visible_competition(competition_id));
-- Applicants read only their own entry. Inserts and status changes go through the server (service role).
drop policy if exists "own read" on public.competition_applications;
create policy "own read" on public.competition_applications for select using (profile_id = auth.uid());

-- ---------------------------------------------------------------- unpublished starting content
insert into public.programs (slug, title, category, status, application_state, sort_order) values
  ('idea-lab', '{"uz":"Idea Lab","en":"Idea Lab","ru":"Idea Lab"}', 'incubation', 'draft', 'upcoming', 1),
  ('pre-incubation', '{"uz":"Pre-inkubatsiya","en":"Pre-incubation","ru":"Преинкубация"}', 'incubation', 'draft', 'upcoming', 2),
  ('incubation', '{"uz":"Inkubatsiya","en":"Incubation","ru":"Инкубация"}', 'incubation', 'draft', 'upcoming', 3),
  ('acceleration', '{"uz":"Akseleratsiya","en":"Acceleration","ru":"Акселерация"}', 'incubation', 'draft', 'upcoming', 4),
  ('startup-academy', '{"uz":"Startap akademiyasi","en":"Startup Academy","ru":"Стартап-академия"}', 'academy', 'draft', 'upcoming', 5),
  ('demo-day', '{"uz":"Demo Day","en":"Demo Day","ru":"Demo Day"}', 'incubation', 'draft', 'upcoming', 6)
on conflict (slug) do nothing;

insert into public.projects (slug, name, stage, is_published, display_order) values
  ('tsue-virtual-mentor', 'TSUE Virtual Mentor', 'idea', false, 1),
  ('oqi', 'O‘QI', 'idea', false, 2),
  ('foodscan-ai', 'FoodScan AI', 'idea', false, 3),
  ('smart-pen', 'Smart Pen', 'idea', false, 4),
  ('mehnatstat-ai', 'MehnatStat AI', 'idea', false, 5),
  ('tsue-smart-map', 'TSUE Smart Map', 'idea', false, 6)
on conflict (slug) do nothing;

insert into public.competitions (slug, title, status) values
  ('tsue-startup-challenge-2027', '{"uz":"TSUE STARTUP CHALLENGE 2027","en":"TSUE STARTUP CHALLENGE 2027","ru":"TSUE STARTUP CHALLENGE 2027"}', 'draft')
on conflict (slug) do nothing;
