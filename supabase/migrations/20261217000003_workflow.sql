-- TSUE STATION — transactional workflow functions and integrity triggers.
-- These functions run as one transaction each. The app calls them via supabase.rpc() after its
-- own server-side authorization; EXECUTE is granted to service_role only.

-- ---------------------------------------------------------------- new auth user -> profile + applicant role
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, locale)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    case when new.raw_user_meta_data->>'locale' in ('uz','en','ru') then new.raw_user_meta_data->>'locale' else 'uz' end
  )
  on conflict (id) do nothing;
  insert into public.user_roles (profile_id, role_code) values (new.id, 'applicant') on conflict do nothing;
  return new;
end $$;

-- auth.users belongs to Supabase, so the trigger is only created, never dropped and re-created.
do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_created' and tgrelid = 'auth.users'::regclass) then
    create trigger on_auth_user_created after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
end $$;

-- ---------------------------------------------------------------- notifications helper
create or replace function public.enqueue_notification(p_profile uuid, p_type text, p_data jsonb, p_link text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_chat text;
begin
  insert into public.notifications (profile_id, type, data, link) values (p_profile, p_type, coalesce(p_data, '{}'::jsonb), p_link)
  returning id into v_id;
  -- Queue for Telegram only when the user has a VERIFIED linked account (Phase 2 delivery).
  select provider_chat_id into v_chat from public.external_accounts
   where profile_id = p_profile and provider = 'telegram' and verified_at is not null and provider_chat_id is not null;
  if v_chat is not null then
    insert into public.notification_outbox (notification_id, profile_id, channel, payload)
    values (v_id, p_profile, 'telegram', jsonb_build_object('type', p_type, 'data', p_data, 'link', p_link, 'chat_id', v_chat));
  end if;
  return v_id;
end $$;

-- ---------------------------------------------------------------- application status change
create or replace function public.change_application_status(
  p_application_id uuid,
  p_to text,
  p_actor uuid,
  p_comment text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_app public.applications%rowtype;
  v_project_id uuid;
  v_slug text;
  v_has_outbox boolean;
  v_notification uuid;
begin
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then raise exception 'application_not_found' using errcode = 'P0002'; end if;
  if v_app.status = p_to then raise exception 'status_unchanged' using errcode = 'P0001'; end if;
  if p_to not in ('draft','submitted','under_review','revision_requested','expert_evaluation','approved','rejected','withdrawn') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  update public.applications
     set status = p_to,
         revision_comment = case when p_to = 'revision_requested' then p_comment else revision_comment end,
         submitted_at = case when p_to = 'submitted' then now() else submitted_at end
   where id = p_application_id;

  -- Approval creates an UNPUBLISHED project record. Publication is a separate, explicit admin action.
  if p_to = 'approved' and v_app.project_id is null then
    v_slug := regexp_replace(lower(coalesce(v_app.project_name, 'project')), '[^a-z0-9]+', '-', 'g');
    v_slug := trim(both '-' from v_slug) || '-' || substr(replace(v_app.id::text, '-', ''), 1, 6);
    insert into public.projects (slug, application_id, owner_id, name, tagline, industry_code, applicant_category, stage, program_id, year, is_published)
    values (v_slug, v_app.id, v_app.applicant_id, coalesce(v_app.project_name, v_app.reference_no), null, v_app.industry_code,
            v_app.applicant_category, coalesce(nullif(v_app.current_stage, ''), 'idea'), v_app.program_id, extract(year from now())::int, false)
    returning id into v_project_id;
    update public.applications set project_id = v_project_id where id = p_application_id;
    insert into public.project_members (project_id, full_name, role, experience, is_public)
    select v_project_id, m->>'name', m->>'role', m->>'experience', false
      from jsonb_array_elements(coalesce(v_app.team_members, '[]'::jsonb)) m
     where coalesce(m->>'name', '') <> '';
  end if;

  v_notification := public.enqueue_notification(
    v_app.applicant_id, 'status_changed',
    jsonb_build_object('project', coalesce(v_app.project_name, v_app.reference_no), 'status', p_to, 'reference', v_app.reference_no, 'comment', p_comment),
    '/dashboard/projects/' || v_app.id
  );
  select exists (select 1 from public.notification_outbox o where o.notification_id = v_notification) into v_has_outbox;

  insert into public.project_status_history (application_id, project_id, kind, from_value, to_value, changed_by, comment, notification_status)
  values (p_application_id, coalesce(v_project_id, v_app.project_id), 'application_status', v_app.status, p_to, p_actor, p_comment,
          case when v_has_outbox then 'queued' else 'sent' end);

  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
  values (p_actor, 'application.status_changed', 'applications', p_application_id::text, jsonb_build_object('from', v_app.status, 'to', p_to));

  return jsonb_build_object('application_id', p_application_id, 'from', v_app.status, 'to', p_to, 'project_id', coalesce(v_project_id, v_app.project_id));
end $$;

-- ---------------------------------------------------------------- project stage change
create or replace function public.change_project_stage(
  p_project_id uuid,
  p_to text,
  p_actor uuid,
  p_comment text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_project public.projects%rowtype;
begin
  select * into v_project from public.projects where id = p_project_id for update;
  if not found then raise exception 'project_not_found' using errcode = 'P0002'; end if;
  if v_project.stage = p_to then raise exception 'status_unchanged' using errcode = 'P0001'; end if;
  update public.projects set stage = p_to where id = p_project_id;
  insert into public.project_status_history (application_id, project_id, kind, from_value, to_value, changed_by, comment, notification_status)
  values (v_project.application_id, p_project_id, 'project_stage', v_project.stage, p_to, p_actor, p_comment, 'sent');
  if v_project.owner_id is not null then
    perform public.enqueue_notification(v_project.owner_id, 'stage_changed',
      jsonb_build_object('project', v_project.name, 'stage', p_to, 'comment', p_comment),
      case when v_project.application_id is not null then '/dashboard/projects/' || v_project.application_id else '/dashboard' end);
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
  values (p_actor, 'project.stage_changed', 'projects', p_project_id::text, jsonb_build_object('from', v_project.stage, 'to', p_to));
  return jsonb_build_object('project_id', p_project_id, 'from', v_project.stage, 'to', p_to);
end $$;

-- ---------------------------------------------------------------- evaluation integrity
-- Submitted evaluations are immutable (except staff toggling feedback visibility).
create or replace function public.lock_submitted_evaluation() returns trigger
language plpgsql as $$
begin
  if old.status = 'submitted' then
    if new.status is distinct from old.status or new.total_score is distinct from old.total_score
       or new.comment is distinct from old.comment or new.recommendation is distinct from old.recommendation
       or new.conflict_of_interest is distinct from old.conflict_of_interest then
      raise exception 'evaluation_locked' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists evaluations_lock on public.evaluations;
create trigger evaluations_lock before update on public.evaluations for each row execute function public.lock_submitted_evaluation();

create or replace function public.lock_submitted_scores() returns trigger
language plpgsql as $$
declare v_status text;
begin
  select status into v_status from public.evaluations where id = coalesce(new.evaluation_id, old.evaluation_id);
  if v_status = 'submitted' then raise exception 'evaluation_locked' using errcode = 'P0001'; end if;
  return coalesce(new, old);
end $$;
drop trigger if exists evaluation_scores_lock on public.evaluation_scores;
create trigger evaluation_scores_lock before insert or update or delete on public.evaluation_scores for each row execute function public.lock_submitted_scores();

-- ---------------------------------------------------------------- execute grants (service role only)
revoke all on function public.change_application_status(uuid, text, uuid, text) from public, anon, authenticated;
revoke all on function public.change_project_stage(uuid, text, uuid, text) from public, anon, authenticated;
revoke all on function public.enqueue_notification(uuid, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.change_application_status(uuid, text, uuid, text) to service_role;
grant execute on function public.change_project_stage(uuid, text, uuid, text) to service_role;
grant execute on function public.enqueue_notification(uuid, text, jsonb, text) to service_role;
