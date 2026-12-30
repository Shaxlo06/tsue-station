-- Removes every administrator role from ONE account and lists all accounts afterwards. Grants nothing to anybody.
-- Safe to run again. The account itself and its data are kept.
with target as (
  select id from auth.users where lower(email) = lower('ACCOUNT_EMAIL')
),
revoked as (
  delete from public.user_roles
   where role_code in ('super_admin', 'admin', 'incubation_manager') and profile_id in (select id from target)
  returning profile_id, role_code
),
logged as (
  insert into public.audit_logs (action, entity, entity_id, meta)
  select 'role.revoked', 'user_roles', profile_id::text, jsonb_build_object('role', role_code, 'source', 'sql_editor') from revoked
  returning id
)
select u.id as user_uuid,
       u.email,
       case when u.email_confirmed_at is null then 'NO' else 'yes' end as email_confirmed,
       coalesce((select string_agg(r.role_code, ', ' order by r.role_code) from public.user_roles r
                  where r.profile_id = u.id
                    and not exists (select 1 from revoked x where x.profile_id = r.profile_id and x.role_code = r.role_code)), '-') as roles_now,
       coalesce((select string_agg(x.role_code, ', ' order by x.role_code) from revoked x where x.profile_id = u.id), '-') as revoked_just_now,
       u.created_at
  from auth.users u
 order by u.created_at;
