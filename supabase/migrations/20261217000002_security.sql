-- TSUE STATION — Row Level Security, role helpers and column-level privacy.
-- Model: deny by default. The Next.js server performs authorization first and then uses the
-- service role for privileged writes; these policies protect every direct access path that uses
-- the public anon key (browser, leaked key, future clients) and are the database-level guarantee.

-- ---------------------------------------------------------------- role helpers
create or replace function public.has_any_role(roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.profile_id = auth.uid() and ur.role_code = any(roles)
  );
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_any_role(array['super_admin','admin','incubation_manager']);
$$;

create or replace function public.is_content_visible(p_status text, p_publish_at timestamptz) returns boolean
language sql stable as $$
  select p_status = 'published' or (p_status = 'scheduled' and p_publish_at is not null and p_publish_at <= now());
$$;

-- Ownership / assignment helpers. SECURITY DEFINER so policies can check related tables without
-- re-entering those tables' own RLS (prevents policy recursion and column-privilege errors for anon).
create or replace function public.owns_application(p_application uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.applications a where a.id = p_application and a.applicant_id = auth.uid());
$$;

create or replace function public.owns_editable_application(p_application uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.applications a where a.id = p_application and a.applicant_id = auth.uid() and a.status in ('draft','revision_requested'));
$$;

create or replace function public.is_assigned_expert(p_application uuid, p_without_conflict boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.evaluations e
    where e.application_id = p_application and e.expert_id = auth.uid()
      and (not p_without_conflict or not e.conflict_of_interest)
  );
$$;

create or replace function public.owns_project(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects p where p.id = p_project and p.owner_id = auth.uid());
$$;

create or replace function public.is_published_project(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects p where p.id = p_project and p.is_published);
$$;

create or replace function public.is_project_mentor(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.mentor_assignments ma join public.mentors m on m.id = ma.mentor_id
    where ma.project_id = p_project and m.profile_id = auth.uid()
  );
$$;

create or replace function public.owns_evaluation(p_evaluation uuid, p_only_open boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.evaluations e
    where e.id = p_evaluation and e.expert_id = auth.uid() and (not p_only_open or e.status <> 'submitted')
  );
$$;

create or replace function public.is_investor_account(p_investor uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.investors i where i.id = p_investor and i.profile_id = auth.uid());
$$;

create or replace function public.is_partner_account(p_partner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.partners pa where pa.id = p_partner and pa.profile_id = auth.uid());
$$;

revoke all on function public.is_investor_account(uuid) from public;
revoke all on function public.is_partner_account(uuid) from public;
revoke all on function public.has_any_role(text[]) from public;
revoke all on function public.owns_application(uuid) from public;
revoke all on function public.owns_editable_application(uuid) from public;
revoke all on function public.is_assigned_expert(uuid, boolean) from public;
revoke all on function public.owns_project(uuid) from public;
revoke all on function public.is_published_project(uuid) from public;
revoke all on function public.is_project_mentor(uuid) from public;
revoke all on function public.owns_evaluation(uuid, boolean) from public;
-- anon needs EXECUTE because policies on public tables call these helpers; for anon auth.uid() is
-- null, so every ownership/role helper returns false.
grant execute on function public.has_any_role(text[]) to anon, authenticated, service_role;
grant execute on function public.is_staff() to anon, authenticated, service_role;
grant execute on function public.is_content_visible(text, timestamptz) to anon, authenticated, service_role;
grant execute on function public.owns_application(uuid), public.owns_editable_application(uuid), public.is_assigned_expert(uuid, boolean),
  public.owns_project(uuid), public.is_published_project(uuid), public.is_project_mentor(uuid), public.owns_evaluation(uuid, boolean),
  public.is_investor_account(uuid), public.is_partner_account(uuid)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------- enable RLS everywhere
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- reference data: readable by everyone
create policy "reference read" on public.roles for select using (true);
create policy "reference read" on public.applicant_categories for select using (true);
create policy "reference read" on public.researcher_subtypes for select using (true);
create policy "reference read" on public.industries for select using (true);
create policy "reference read" on public.faculties for select using (true);
create policy "reference read" on public.departments for select using (true);
create policy "staff manage" on public.organizations for all using (public.is_staff()) with check (public.is_staff());
create policy "reference read" on public.evaluation_criteria for select using (true);
create policy "staff manage" on public.evaluation_criteria for all using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------- profiles & roles
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- No insert policy: profiles are created by the auth trigger (security definer).

create policy "own roles read" on public.user_roles for select using (profile_id = auth.uid() or public.is_staff());
-- No insert/update/delete policies: roles are assigned only through authorized server-side operations
-- (service role). Users can never grant themselves privileges.

-- ---------------------------------------------------------------- public content
create policy "public read" on public.programs for select using (public.is_content_visible(status, publish_at) or public.is_staff());
create policy "public read" on public.events for select using (public.is_content_visible(status, publish_at) or public.is_staff());
create policy "public read" on public.news for select using (public.is_content_visible(status, publish_at) or public.is_staff());
create policy "public read" on public.competitions for select using (public.is_content_visible(status, publish_at) or public.is_staff());
create policy "public read" on public.partners for select using (public.is_content_visible(status, publish_at) or public.is_staff());
create policy "public read" on public.mentors for select using (public.is_content_visible(status, publish_at) or public.is_staff() or profile_id = auth.uid());
create policy "public read" on public.investors for select using (public.is_content_visible(status, publish_at) or public.is_staff() or profile_id = auth.uid());
create policy "public read" on public.content_sections for select using (status = 'published' or public.is_staff());
create policy "public read" on public.site_settings for select using (key in ('contact','social','seo') or public.is_staff());

do $$
declare t text;
begin
  for t in select unnest(array['programs','events','news','competitions','partners','mentors','investors','content_sections','site_settings'])
  loop
    execute format('create policy "staff manage" on public.%I for all using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Column-level privacy: private contact details of mentors/investors are never readable with the anon key.
revoke select on public.mentors from anon;
grant select (id, slug, full_name, photo_url, position, organization, expertise, experience, languages, availability, bio, status, publish_at, is_demo, created_at, updated_at) on public.mentors to anon;
revoke select on public.investors from anon;
grant select (id, slug, name, investor_type, logo_url, description, industries, stages, website, status, publish_at, is_demo, created_at, updated_at) on public.investors to anon;

-- ---------------------------------------------------------------- applications (confidential)
create policy "owner read" on public.applications for select using (
  applicant_id = auth.uid()
  or public.is_staff()
  or public.is_assigned_expert(id)
);
create policy "owner create draft" on public.applications for insert with check (applicant_id = auth.uid() and status = 'draft');
create policy "owner edit draft" on public.applications for update
  using (applicant_id = auth.uid() and status in ('draft','revision_requested'))
  with check (applicant_id = auth.uid() and status in ('draft','revision_requested','submitted','withdrawn'));
create policy "staff manage" on public.applications for all using (public.is_staff()) with check (public.is_staff());

create policy "owner read" on public.application_documents for select using (
  public.owns_application(application_id)
  or public.is_staff()
  or public.is_assigned_expert(application_id, true)
);
create policy "owner add" on public.application_documents for insert with check (
  uploaded_by = auth.uid() and public.owns_editable_application(application_id)
);
create policy "owner delete" on public.application_documents for delete using (public.owns_editable_application(application_id));
create policy "staff manage" on public.application_documents for all using (public.is_staff()) with check (public.is_staff());

create policy "staff manage" on public.program_applications for all using (public.is_staff()) with check (public.is_staff());
create policy "owner read" on public.program_applications for select using (public.owns_application(application_id));

-- ---------------------------------------------------------------- projects
create policy "public or owner read" on public.projects for select using (is_published or owner_id = auth.uid() or public.is_staff() or public.is_project_mentor(id));
create policy "staff manage" on public.projects for all using (public.is_staff()) with check (public.is_staff());

create policy "public members read" on public.project_members for select using (
  (is_public and public.is_published_project(project_id)) or public.owns_project(project_id) or public.is_staff()
);
create policy "staff manage" on public.project_members for all using (public.is_staff()) with check (public.is_staff());

create policy "public docs read" on public.project_documents for select using (
  (is_public and public.is_published_project(project_id)) or public.owns_project(project_id) or public.is_staff()
);
create policy "staff manage" on public.project_documents for all using (public.is_staff()) with check (public.is_staff());

create policy "owner read" on public.project_status_history for select using (
  public.is_staff() or public.owns_application(application_id) or public.owns_project(project_id)
);

create policy "owner read" on public.project_milestones for select using (
  public.is_staff() or public.owns_project(project_id) or public.is_project_mentor(project_id)
);
create policy "staff manage" on public.project_milestones for all using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------- evaluation
create policy "staff manage" on public.experts for all using (public.is_staff()) with check (public.is_staff());
create policy "own expert read" on public.experts for select using (profile_id = auth.uid());

create policy "expert own" on public.evaluations for select using (expert_id = auth.uid() or public.is_staff()
  or (feedback_visible and status = 'submitted' and public.owns_application(application_id)));
create policy "expert edit draft" on public.evaluations for update using (expert_id = auth.uid() and status <> 'submitted') with check (expert_id = auth.uid());
create policy "staff manage" on public.evaluations for all using (public.is_staff()) with check (public.is_staff());

create policy "expert own scores" on public.evaluation_scores for select using (public.owns_evaluation(evaluation_id) or public.is_staff());
create policy "expert write scores" on public.evaluation_scores for all using (public.owns_evaluation(evaluation_id, true)) with check (public.owns_evaluation(evaluation_id, true));

-- ---------------------------------------------------------------- mentorship
create or replace function public.can_access_assignment(p_assignment uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff() or exists (
    select 1 from public.mentor_assignments ma
    join public.mentors m on m.id = ma.mentor_id
    join public.projects p on p.id = ma.project_id
    where ma.id = p_assignment and (m.profile_id = auth.uid() or p.owner_id = auth.uid())
  );
$$;
grant execute on function public.can_access_assignment(uuid) to authenticated, service_role;

create policy "participants read" on public.mentor_assignments for select using (public.can_access_assignment(id));
create policy "staff manage" on public.mentor_assignments for all using (public.is_staff()) with check (public.is_staff());
create policy "participants" on public.mentorship_sessions for select using (public.can_access_assignment(assignment_id));
create policy "participants" on public.mentorship_tasks for select using (public.can_access_assignment(assignment_id));
create policy "participants" on public.mentorship_messages for select using (public.can_access_assignment(assignment_id));
create policy "participants write" on public.mentorship_messages for insert with check (author_id = auth.uid() and public.can_access_assignment(assignment_id));

-- ---------------------------------------------------------------- investors, partners, funding
create policy "investor own" on public.investment_requests for select using (
  public.is_staff()
  or public.is_investor_account(investor_id)
  or (status in ('awaiting_consent','approved','declined') and public.owns_project(project_id))
);
create policy "staff manage" on public.investment_requests for all using (public.is_staff()) with check (public.is_staff());
create policy "staff manage" on public.partner_projects for all using (public.is_staff()) with check (public.is_staff());
create policy "partner own read" on public.partner_projects for select using (public.is_partner_account(partner_id));
create policy "public funding" on public.funding_records for select using (is_public and is_verified or public.is_staff());
create policy "staff manage" on public.funding_records for all using (public.is_staff()) with check (public.is_staff());
create policy "public commercialization" on public.commercialization_records for select using (is_public or public.is_staff());
create policy "staff manage" on public.commercialization_records for all using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------- public forms (writes go through rate-limited server routes)
create policy "staff manage" on public.event_registrations for all using (public.is_staff()) with check (public.is_staff());
create policy "staff manage" on public.newsletter_subscribers for all using (public.is_staff()) with check (public.is_staff());
create policy "staff manage" on public.contact_messages for all using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------- notifications
create policy "own notifications" on public.notifications for select using (profile_id = auth.uid());
create policy "own notifications read flag" on public.notifications for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());
-- notification_outbox, audit_logs, integration_*: service role only (no policies => denied for anon/authenticated)
create policy "staff read" on public.audit_logs for select using (public.has_any_role(array['super_admin','admin']));
create policy "own external accounts" on public.external_accounts for select using (profile_id = auth.uid() or public.is_staff());
