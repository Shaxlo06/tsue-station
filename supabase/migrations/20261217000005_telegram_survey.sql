-- TSUE STATION Telegram bot: registration and category-specific surveys.
-- Draft personal data is temporary until explicit consent is recorded.

create extension if not exists pgcrypto;

-- Kept self-contained because the Telegram phase can be deployed before the web schema.
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table if not exists public.telegram_users (
  id uuid primary key default gen_random_uuid(),
  telegram_user_id text not null unique check (telegram_user_id ~ '^[0-9]{1,20}$'),
  telegram_chat_id text not null check (telegram_chat_id ~ '^-?[0-9]{1,20}$'),
  telegram_username text check (telegram_username is null or char_length(telegram_username) <= 64),
  full_name text,
  phone text,
  language text check (language is null or language in ('uz', 'ru', 'en')),
  user_category text check (user_category is null or user_category in ('student', 'staff', 'researcher', 'partner')),
  personal_data_consent boolean not null default false,
  consented_at timestamptz,
  is_temporary boolean not null default true,
  expires_at timestamptz default (now() + interval '30 days'),
  registered_at timestamptz not null default now(),
  completed_at timestamptz,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((personal_data_consent and not is_temporary and consented_at is not null and expires_at is null) or not personal_data_consent)
);
create index if not exists telegram_users_draft_expiry_idx on public.telegram_users (expires_at) where is_temporary;

create table if not exists public.telegram_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.telegram_users(id) on delete cascade,
  state text not null default 'language' check (state in (
    'language', 'category', 'full_name', 'phone', 'survey', 'review',
    'edit_select', 'edit_name', 'edit_phone', 'edit_question', 'completed'
  )),
  current_question_order integer not null default 1 check (current_question_order between 1 and 10),
  survey_status text not null default 'not_started' check (survey_status in (
    'not_started', 'in_progress', 'awaiting_confirmation', 'completed'
  )),
  editing_question_order integer check (editing_question_order is null or editing_question_order between 1 and 10),
  started_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.survey_questions (
  id uuid primary key default gen_random_uuid(),
  question_key text not null unique,
  category text not null check (category in ('student', 'staff', 'researcher', 'partner')),
  position integer not null check (position between 1 and 10),
  answer_type text not null default 'text' check (answer_type in ('text', 'researcher_status')),
  prompt_uz text not null check (char_length(btrim(prompt_uz)) > 0),
  prompt_ru text not null check (char_length(btrim(prompt_ru)) > 0),
  prompt_en text not null check (char_length(btrim(prompt_en)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category, position),
  check ((answer_type = 'researcher_status' and category = 'researcher' and position = 1) or answer_type = 'text')
);

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.telegram_users(id) on delete cascade,
  question_id uuid not null references public.survey_questions(id) on delete restrict,
  response_text text not null check (char_length(btrim(response_text)) > 0),
  answered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, question_id)
);
create index if not exists survey_responses_user_idx on public.survey_responses (user_id);

create table if not exists public.survey_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.telegram_users(id) on delete cascade,
  category text not null check (category in ('student', 'staff', 'researcher', 'partner')),
  status text not null default 'in_progress' check (status in ('not_started', 'in_progress', 'awaiting_confirmation', 'completed')),
  consent_accepted boolean not null default false,
  consented_at timestamptz,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((consent_accepted and consented_at is not null and status = 'completed') or not consent_accepted)
);
create index if not exists survey_submissions_status_idx on public.survey_submissions (status, created_at);

create table if not exists public.processed_telegram_updates (
  update_id bigint primary key,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create index if not exists processed_telegram_updates_received_idx on public.processed_telegram_updates (received_at);

drop trigger if exists telegram_users_updated on public.telegram_users;
create trigger telegram_users_updated before update on public.telegram_users
  for each row execute function public.set_updated_at();
drop trigger if exists telegram_sessions_updated on public.telegram_sessions;
create trigger telegram_sessions_updated before update on public.telegram_sessions
  for each row execute function public.set_updated_at();
drop trigger if exists survey_questions_updated on public.survey_questions;
create trigger survey_questions_updated before update on public.survey_questions
  for each row execute function public.set_updated_at();
drop trigger if exists survey_responses_updated on public.survey_responses;
create trigger survey_responses_updated before update on public.survey_responses
  for each row execute function public.set_updated_at();
drop trigger if exists survey_submissions_updated on public.survey_submissions;
create trigger survey_submissions_updated before update on public.survey_submissions
  for each row execute function public.set_updated_at();

insert into public.survey_questions
  (question_key, category, position, answer_type, prompt_uz, prompt_ru, prompt_en)
values
  ('student_faculty', 'student', 1, 'text', 'Qaysi fakultetda tahsil olasiz?', 'На каком факультете вы учитесь?', 'Which faculty do you study at?'),
  ('student_group', 'student', 2, 'text', 'Guruhingizni kiriting.', 'Укажите вашу группу.', 'Enter your group.'),
  ('student_interests', 'student', 3, 'text', 'Qaysi soha va yo‘nalishlarga qiziqasiz?', 'Какие сферы и направления вас интересуют?', 'Which fields and areas are you interested in?'),
  ('student_skills', 'student', 4, 'text', 'Qanday bilim va amaliy ko‘nikmalarga egasiz?', 'Какими знаниями и практическими навыками вы обладаете?', 'What knowledge and practical skills do you have?'),
  ('student_idea', 'student', 5, 'text', 'Sizda innovatsion g‘oya yoki startap loyihasi bormi? Agar mavjud bo‘lsa, qisqacha bayon qiling.', 'Есть ли у вас инновационная идея или стартап-проект? Если да, кратко опишите.', 'Do you have an innovative idea or startup project? If so, briefly describe it.'),
  ('student_projects', 'student', 6, 'text', 'Qanday loyihalarda ishtirok etishni xohlaysiz?', 'В каких проектах вы хотели бы участвовать?', 'What kinds of projects would you like to participate in?'),
  ('student_future_product', 'student', 7, 'text', 'Kelajakda qanday loyiha yoki mahsulot yaratishni xohlaysiz?', 'Какой проект или продукт вы хотели бы создать в будущем?', 'What kind of project or product would you like to create in the future?'),
  ('student_support', 'student', 8, 'text', 'G‘oyalaringizni amalga oshirish uchun qanday yordamga ehtiyojingiz bor?', 'Какая помощь вам необходима для реализации ваших идей?', 'What support do you need to implement your ideas?'),
  ('student_opportunities', 'student', 9, 'text', 'Qanday qo‘shimcha imkoniyatlar, vositalar yoki sharoitlar yaratilishini taklif qilasiz?', 'Какие дополнительные возможности, инструменты или условия вы предлагаете создать?', 'What additional opportunities, tools, or conditions would you suggest creating?'),
  ('student_resources', 'student', 10, 'text', 'Loyihalar ustida ishlashingiz uchun qanday resurslar, imkoniyatlar va sharoitlar yaratilishini xohlaysiz?', 'Какие ресурсы, возможности и условия вы хотели бы получить для работы над проектами?', 'What resources, opportunities, and conditions would you like to have for working on projects?'),

  ('researcher_status', 'researcher', 1, 'researcher_status', 'Ilmiy maqomingizni tanlang.', 'Выберите ваш научный статус.', 'Select your research status.'),
  ('researcher_specialty', 'researcher', 2, 'text', 'Ixtisosligingizni kiriting.', 'Укажите вашу специальность.', 'Enter your specialty.'),
  ('researcher_product', 'researcher', 3, 'text', 'Qanday ilmiy mahsulot yoki innovatsion ishlanma yaratmoqchisiz?', 'Какой научный продукт или инновационную разработку вы хотите создать?', 'What scientific product or innovative development would you like to create?'),
  ('researcher_support', 'researcher', 4, 'text', 'Ilmiy loyihangizni ishlab chiqishda qanday yordam kerak?', 'Какая помощь вам нужна при разработке научного проекта?', 'What support do you need to develop your research project?'),
  ('researcher_implementation', 'researcher', 5, 'text', 'Ilmiy natijalaringizni qayerda amaliyotga joriy etmoqchisiz?', 'Где вы хотели бы внедрить результаты исследования на практике?', 'Where would you like to implement your research results in practice?'),
  ('researcher_commercialization', 'researcher', 6, 'text', 'Ilmiy ishlanmangizni tijoratlashtirish yoki unga investitsiya jalb qilishga ehtiyojingiz bormi?', 'Нуждаетесь ли вы в коммерциализации научной разработки или привлечении инвестиций?', 'Do you need to commercialize your research development or attract investment for it?'),
  ('researcher_opportunities', 'researcher', 7, 'text', 'Qanday qo‘shimcha imkoniyat va sharoitlar yaratilishini taklif qilasiz?', 'Какие дополнительные возможности и условия вы предлагаете создать?', 'What additional opportunities and conditions would you suggest creating?'),
  ('researcher_problems', 'researcher', 8, 'text', 'Ilmiy loyihangizda qanday muammolarga duch kelmoqdasiz?', 'С какими проблемами вы сталкиваетесь в своём научном проекте?', 'What challenges are you facing in your research project?'),
  ('researcher_collaboration', 'researcher', 9, 'text', 'Qanday mutaxassislar bilan hamkorlik qilmoqchisiz?', 'С какими специалистами вы хотели бы сотрудничать?', 'What specialists would you like to collaborate with?'),
  ('researcher_impact', 'researcher', 10, 'text', 'Ilmiy ishlanmangizdan qanday iqtisodiy yoki ijtimoiy natija kutmoqdasiz?', 'Какого экономического или социального результата вы ожидаете от своей научной разработки?', 'What economic or social outcome do you expect from your research development?'),

  ('staff_department', 'staff', 1, 'text', 'Qaysi kafedra yoki bo‘limda faoliyat yuritasiz?', 'На какой кафедре или в каком подразделении вы работаете?', 'Which department or unit do you work in?'),
  ('staff_expertise', 'staff', 2, 'text', 'Qaysi soha va yo‘nalishlarda tajribalisiz?', 'В каких сферах и направлениях у вас есть опыт?', 'In which fields and areas do you have experience?'),
  ('staff_improvements', 'staff', 3, 'text', 'Faoliyatingizni takomillashtirish bo‘yicha qanday takliflaringiz bor?', 'Какие у вас есть предложения по совершенствованию вашей деятельности?', 'What suggestions do you have for improving your professional activities?'),
  ('staff_innovation', 'staff', 4, 'text', 'Qanday innovatsion loyiha yoki mahsulot yaratmoqchisiz?', 'Какой инновационный проект или продукт вы хотите создать?', 'What innovative project or product would you like to create?'),
  ('staff_support', 'staff', 5, 'text', 'G‘oya va loyihalaringizni amalga oshirish uchun qanday yordam kerak?', 'Какая помощь нужна для реализации ваших идей и проектов?', 'What support do you need to implement your ideas and projects?'),
  ('staff_projects', 'staff', 6, 'text', 'Qanday loyihalarda ishlashni xohlaysiz?', 'Над какими проектами вы хотели бы работать?', 'What kinds of projects would you like to work on?'),
  ('staff_mentoring', 'staff', 7, 'text', 'Mentor yoki ekspert sifatida qaysi yo‘nalishlarda ishtirok eta olasiz?', 'В каких направлениях вы можете участвовать в качестве ментора или эксперта?', 'In which areas can you participate as a mentor or expert?'),
  ('staff_opportunities', 'staff', 8, 'text', 'Qanday qo‘shimcha imkoniyatlar, vositalar yoki sharoitlar yaratilishini taklif qilasiz?', 'Какие дополнительные возможности, инструменты или условия вы предлагаете создать?', 'What additional opportunities, tools, or conditions would you suggest creating?'),

  ('partner_name', 'partner', 1, 'text', 'Tashkilotingiz nomini kiriting.', 'Укажите название вашей организации.', 'Enter the name of your organization.'),
  ('partner_activity', 'partner', 2, 'text', 'Asosiy faoliyat yo‘nalishi qanday?', 'Каково основное направление деятельности вашей организации?', 'What is your organization’s main area of activity?'),
  ('partner_needs', 'partner', 3, 'text', 'Tashkilotingizda qanday innovatsion yechimlarga ehtiyoj mavjud?', 'Какие инновационные решения необходимы вашей организации?', 'What innovative solutions does your organization need?'),
  ('partner_product', 'partner', 4, 'text', 'Qanday loyiha yoki mahsulot ishlab chiqilishidan manfaatdorsiz?', 'В разработке какого проекта или продукта вы заинтересованы?', 'What kind of project or product are you interested in developing?'),
  ('partner_joint_projects', 'partner', 5, 'text', 'Universitet bilan qanday qo‘shma loyihalarni amalga oshirishni taklif qilasiz?', 'Какие совместные проекты с университетом вы предлагаете реализовать?', 'What joint projects with the university would you propose implementing?'),
  ('partner_involvement', 'partner', 6, 'text', 'Talabalar va ilmiy izlanuvchilarni qanday loyihalarga jalb qila olasiz?', 'К каким проектам вы можете привлечь студентов и исследователей?', 'What projects could you involve students and researchers in?'),
  ('partner_support_startups', 'partner', 7, 'text', 'Startap va innovatsion loyihalarni qo‘llab-quvvatlaysizmi?', 'Поддерживаете ли вы стартапы и инновационные проекты?', 'Do you support startups and innovative projects?'),
  ('partner_proposals', 'partner', 8, 'text', 'TSUE STATION bilan hamkorlik bo‘yicha qanday takliflaringiz bor?', 'Какие у вас есть предложения по сотрудничеству с TSUE STATION?', 'What proposals do you have for cooperation with TSUE STATION?')
on conflict do nothing; -- wording edited later in the database is kept

-- Final confirmation is atomic and refuses incomplete submissions.
create or replace function public.complete_telegram_survey(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_category text;
  v_required integer;
  v_answered integer;
begin
  select user_category into v_category
    from public.telegram_users
   where id = p_user_id and is_temporary and not personal_data_consent
   for update;
  if not found or v_category is null then
    raise exception 'telegram_user_not_confirmable' using errcode = 'P0001';
  end if;

  select count(*) into v_required from public.survey_questions where category = v_category;
  select count(*) into v_answered
    from public.survey_responses r
    join public.survey_questions q on q.id = r.question_id
   where r.user_id = p_user_id and q.category = v_category;
  if v_required = 0 or v_answered <> v_required then
    raise exception 'telegram_survey_incomplete' using errcode = 'P0001';
  end if;

  update public.telegram_users
     set personal_data_consent = true,
         consented_at = now(),
         is_temporary = false,
         expires_at = null,
         completed_at = now()
   where id = p_user_id;

  update public.telegram_sessions
     set state = 'completed', survey_status = 'completed', editing_question_order = null
   where user_id = p_user_id;

  insert into public.survey_submissions
    (user_id, category, status, consent_accepted, consented_at, completed_at)
  values
    (p_user_id, v_category, 'completed', true, now(), now())
  on conflict (user_id) do update set
    category = excluded.category,
    status = 'completed',
    consent_accepted = true,
    consented_at = excluded.consented_at,
    completed_at = excluded.completed_at;
end;
$$;

-- Called by the server-side webhook. Cascades remove sessions, answers and submissions
-- for drafts that never received consent. Old idempotency keys are also pruned.
create or replace function public.cleanup_telegram_bot_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.telegram_users
   where is_temporary and not personal_data_consent and expires_at < now();
  delete from public.processed_telegram_updates
   where received_at < now() - interval '14 days';
end;
$$;

alter table public.telegram_users enable row level security;
alter table public.telegram_sessions enable row level security;
alter table public.survey_questions enable row level security;
alter table public.survey_responses enable row level security;
alter table public.survey_submissions enable row level security;
alter table public.processed_telegram_updates enable row level security;

-- No anon/authenticated policies are created: Telegram PII is service-role only.
revoke all on table public.telegram_users from anon, authenticated;
revoke all on table public.telegram_sessions from anon, authenticated;
revoke all on table public.survey_questions from anon, authenticated;
revoke all on table public.survey_responses from anon, authenticated;
revoke all on table public.survey_submissions from anon, authenticated;
revoke all on table public.processed_telegram_updates from anon, authenticated;
revoke all on function public.complete_telegram_survey(uuid) from public, anon, authenticated;
revoke all on function public.cleanup_telegram_bot_data() from public, anon, authenticated;
grant execute on function public.complete_telegram_survey(uuid) to service_role;
grant execute on function public.cleanup_telegram_bot_data() to service_role;
