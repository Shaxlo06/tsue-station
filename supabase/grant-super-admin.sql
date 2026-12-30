-- Gives super_admin to ONE account: the confirmed owner of the address below. Nothing else is changed.
-- The role is stored against the account's UUID (user_roles.profile_id = auth.users.id), so changing an e-mail address
-- later neither moves nor copies it. Safe to run again. Do not commit a copy that contains a real address.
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

  insert into public.user_roles (profile_id, role_code) values (v_id, 'super_admin') on conflict (profile_id, role_code) do nothing;
  if found then
    insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
    values (v_id, 'role.super_admin_granted', 'user_roles', v_id::text, '{"source":"sql_editor"}');
  end if;
end $$;

-- Everyone who can open the admin panel. Expected: exactly one row, yours.
select r.profile_id as user_uuid, u.email, r.role_code, u.email_confirmed_at, p.is_active
  from public.user_roles r
  join auth.users u on u.id = r.profile_id
  join public.profiles p on p.id = r.profile_id
 where r.role_code in ('super_admin', 'admin', 'incubation_manager')
 order by r.created_at;
