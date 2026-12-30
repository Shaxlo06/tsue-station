-- Makes ONE account the only super administrator: the confirmed account with the address below.
-- Ask the owner for the address; never take it from another source. Do not commit a copy that contains a real address.
-- The role is stored against the account's UUID, so changing an e-mail address later neither moves nor copies it.
-- If the account does not exist or is not confirmed, everything stops and nothing changes. Safe to run again.
do $$
declare
  v_email constant text := lower('OWNER_EMAIL');
  v_id uuid;
  v_confirmed timestamptz;
  v_matches int;
begin
  select count(*) into v_matches from auth.users where lower(email) = v_email;
  if v_matches = 0 then
    raise exception 'STOPPED: no account is registered with %. Nothing was changed.', v_email;
  elsif v_matches > 1 then
    raise exception 'STOPPED: % accounts use %. Nothing was changed.', v_matches, v_email;
  end if;

  select id, email_confirmed_at into v_id, v_confirmed from auth.users where lower(email) = v_email;
  if v_confirmed is null then
    raise exception 'STOPPED: % is registered but the e-mail is not confirmed yet. Nothing was changed.', v_email;
  end if;

  -- Normally created by the sign-up trigger.
  insert into public.profiles (id, email) values (v_id, v_email) on conflict (id) do nothing;

  with revoked as (
    delete from public.user_roles where role_code = 'super_admin' and profile_id <> v_id returning profile_id
  )
  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
  select v_id, 'role.revoked', 'user_roles', profile_id::text, '{"role":"super_admin","source":"sql_editor"}'::jsonb from revoked;

  insert into public.user_roles (profile_id, role_code) values (v_id, 'super_admin') on conflict (profile_id, role_code) do nothing;
  if found then
    insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
    values (v_id, 'role.super_admin_granted', 'user_roles', v_id::text, '{"source":"sql_editor"}');
  end if;

  -- From now on the database refuses a second super administrator.
  create unique index if not exists user_roles_single_super_admin on public.user_roles (role_code) where role_code = 'super_admin';
end $$;

-- Everyone who can open the admin panel. Expected: exactly one row, the owner's.
select r.profile_id as user_uuid, u.email, r.role_code, u.email_confirmed_at, p.is_active
  from public.user_roles r
  join auth.users u on u.id = r.profile_id
  join public.profiles p on p.id = r.profile_id
 where r.role_code in ('super_admin', 'admin', 'incubation_manager')
 order by r.created_at;
