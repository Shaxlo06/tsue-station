-- TSUE STATION — there can be only one super administrator. The database refuses a second one, whatever adds it.
do $$
begin
  if (select count(*) from public.user_roles where role_code = 'super_admin') <= 1 then
    create unique index if not exists user_roles_single_super_admin on public.user_roles (role_code) where role_code = 'super_admin';
  else
    raise notice 'Several super administrators exist. Run supabase/grant-super-admin.sql, which leaves only the owner.';
  end if;
end $$;
