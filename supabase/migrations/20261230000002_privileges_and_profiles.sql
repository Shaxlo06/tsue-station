-- TSUE STATION — explicit API privileges and profiles for accounts that existed before the schema.
--
-- Table privileges are written out instead of relying on the project's default privileges, which differ between
-- Supabase projects. The website writes only through the server (service role). Browser-side roles can only read,
-- and RLS decides which rows. In particular a signed-in user cannot edit profiles.email, is_active or a role.

do $$
declare t text;
begin
  for t in select unnest(array[
    'roles','applicant_categories','researcher_subtypes','industries','organizations','faculties','departments',
    'profiles','user_roles','programs','applications','application_documents','program_applications','projects',
    'project_members','project_documents','project_status_history','project_milestones','experts','evaluation_criteria',
    'evaluations','evaluation_scores','mentors','mentor_assignments','mentorship_sessions','mentorship_tasks',
    'mentorship_messages','investors','investment_requests','partners','partner_projects','funding_records',
    'commercialization_records','competitions','events','event_registrations','news','notifications',
    'notification_outbox','newsletter_subscribers','site_settings','content_sections','contact_messages','audit_logs',
    'external_accounts','account_link_codes','integration_settings','integration_events','competition_criteria',
    'competition_jury','competition_applications','competition_scores'])
  loop
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;

  -- Rows shown to visitors are limited by RLS to published ones.
  for t in select unnest(array[
    'roles','applicant_categories','researcher_subtypes','industries','faculties','departments','evaluation_criteria',
    'programs','events','news','competitions','competition_criteria','competition_jury','partners','content_sections',
    'site_settings','projects','project_members','project_documents','funding_records','commercialization_records'])
  loop
    execute format('grant select on table public.%I to anon, authenticated', t);
  end loop;

  -- Signed-in users: their own rows, limited by RLS.
  for t in select unnest(array[
    'organizations','profiles','user_roles','applications','application_documents','program_applications',
    'project_status_history','project_milestones','experts','evaluations','evaluation_scores','mentor_assignments',
    'mentorship_sessions','mentorship_tasks','mentorship_messages','investment_requests','partner_projects',
    'event_registrations','notifications','audit_logs','external_accounts','competition_applications',
    'competition_scores'])
  loop
    execute format('grant select on table public.%I to authenticated', t);
  end loop;
end $$;

-- Private contact details of mentors and investors are readable by the server only.
-- (profile_id is needed by nobody outside the server either.)
grant select (id, slug, full_name, photo_url, position, organization, expertise, experience, languages, availability, bio, status, publish_at, is_demo, created_at, updated_at) on public.mentors to anon, authenticated;
grant select (id, slug, name, investor_type, logo_url, description, industries, stages, website, status, publish_at, is_demo, created_at, updated_at) on public.investors to anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant all on table public.telegram_users, public.telegram_sessions, public.survey_questions, public.survey_responses,
  public.survey_submissions, public.processed_telegram_updates to service_role;

-- Accounts created before the sign-up trigger existed get the same profile and role as new ones.
insert into public.profiles (id, email, full_name, locale)
select u.id, u.email, coalesce(u.raw_user_meta_data->>'full_name', ''),
       case when u.raw_user_meta_data->>'locale' in ('uz','en','ru') then u.raw_user_meta_data->>'locale' else 'uz' end
  from auth.users u
on conflict (id) do nothing;

insert into public.user_roles (profile_id, role_code)
select p.id, 'applicant' from public.profiles p
 where not exists (select 1 from public.user_roles r where r.profile_id = p.id)
on conflict do nothing;

-- Make the Data API pick up new tables immediately.
notify pgrst, 'reload schema';
