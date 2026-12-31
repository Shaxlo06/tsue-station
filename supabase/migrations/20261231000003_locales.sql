-- Five more interface languages: Simplified Chinese, Kazakh, Kyrgyz, Tajik and Karakalpak.
-- Only widens the list of languages a profile may store. No row is changed; translated content already lives in jsonb.
-- Safe to run more than once.
alter table public.profiles drop constraint if exists profiles_locale_check;
alter table public.profiles add constraint profiles_locale_check
  check (locale in ('uz', 'en', 'ru', 'zh-Hans', 'kk', 'ky', 'tg', 'kaa'));

-- Same function as in 20261217000003_workflow.sql, with the longer list. New accounts still get the applicant role only.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, locale)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    case when new.raw_user_meta_data->>'locale' in ('uz', 'en', 'ru', 'zh-Hans', 'kk', 'ky', 'tg', 'kaa') then new.raw_user_meta_data->>'locale' else 'uz' end
  )
  on conflict (id) do nothing;
  insert into public.user_roles (profile_id, role_code) values (new.id, 'applicant') on conflict do nothing;
  return new;
end $$;
