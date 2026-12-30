-- TSUE STATION — organizations of Uzbekistan's startup ecosystem (the section above the footer).
-- Additive: one new table, nothing existing is changed. They are not partners unless is_confirmed_partner is set.

create table if not exists public.ecosystem_organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null default '{}'::jsonb,
  short_name text,
  logo_url text,
  website text check (public.is_http_url(website)),
  description jsonb not null default '{}'::jsonb,
  category text not null default 'other' check (category in ('government','support','venture_fund','accelerator','other')),
  sort_order int not null default 100,
  is_visible boolean not null default true,
  is_confirmed_partner boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  publish_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ecosystem_organizations_order_idx on public.ecosystem_organizations (status, sort_order);

drop trigger if exists ecosystem_organizations_updated_at on public.ecosystem_organizations;
create trigger ecosystem_organizations_updated_at before update on public.ecosystem_organizations
  for each row execute function public.set_updated_at();

alter table public.ecosystem_organizations enable row level security;
drop policy if exists "public read" on public.ecosystem_organizations;
create policy "public read" on public.ecosystem_organizations for select
  using ((is_visible and public.is_content_visible(status, publish_at)) or public.is_staff());

-- Writes only through the server, like every other content table.
revoke all on table public.ecosystem_organizations from public, anon, authenticated;
grant select on table public.ecosystem_organizations to anon, authenticated;
grant all on table public.ecosystem_organizations to service_role;

-- Starting list, checked on the official websites. Inserted only into an empty table, so running this again does not
-- bring back an organization the administrator has deleted.
insert into public.ecosystem_organizations (slug, short_name, name, description, website, category, sort_order, status)
select v.slug, v.short_name, v.name::jsonb, v.description::jsonb, v.website, v.category, v.sort_order, 'published'
from (values
  ('talim-va-ilm-fan-vazirligi', null, '{"uz":"Ta’lim va ilm-fan vazirligi","en":"Ministry of Education and Science","ru":"Министерство образования и науки"}', '{"uz":"Ta’lim, ilm-fan va innovatsiyalar sohasidagi davlat siyosati.","en":"State policy in education, science and innovation.","ru":"Государственная политика в сфере образования, науки и инноваций."}', 'https://gov.uz/edu', 'government', 10),
  ('innovatsion-rivojlanish-agentligi', null, '{"uz":"Innovatsion rivojlanish agentligi","en":"Agency for Innovative Development","ru":"Агентство инновационного развития"}', '{"uz":"Innovatsion va ilmiy-texnologik rivojlanish, ishlanmalarni tijoratlashtirish.","en":"Innovation, science and technology development, and commercialization of research.","ru":"Инновационное и научно-технологическое развитие, коммерциализация разработок."}', 'https://gov.uz/innovation', 'government', 20),
  ('raqamli-texnologiyalar-vazirligi', null, '{"uz":"Raqamli texnologiyalar vazirligi","en":"Ministry of Digital Technologies","ru":"Министерство цифровых технологий"}', '{"uz":"Raqamli iqtisodiyot va axborot texnologiyalari sohasidagi davlat siyosati.","en":"State policy in the digital economy and information technology.","ru":"Государственная политика в сфере цифровой экономики и информационных технологий."}', 'https://gov.uz/digital', 'government', 30),
  ('yoshlar-ishlari-agentligi', null, '{"uz":"Yoshlar ishlari agentligi","en":"Youth Affairs Agency","ru":"Агентство по делам молодёжи"}', '{"uz":"Yoshlar tashabbuslari va tadbirkorligini qo‘llab-quvvatlash.","en":"Support for youth initiatives and entrepreneurship.","ru":"Поддержка молодёжных инициатив и предпринимательства."}', 'https://gov.uz/yoshlar', 'government', 40),
  ('savdo-sanoat-palatasi', null, '{"uz":"O‘zbekiston Savdo-sanoat palatasi","en":"Chamber of Commerce and Industry of Uzbekistan","ru":"Торгово-промышленная палата Узбекистана"}', '{"uz":"Tadbirkorlarni qo‘llab-quvvatlash va ularning manfaatlarini himoya qilish.","en":"Supports businesses and represents their interests.","ru":"Поддержка предпринимателей и защита их интересов."}', 'https://chamber.uz', 'support', 50),
  ('it-park-uzbekistan', 'IT Park', '{"uz":"IT Park Uzbekistan","en":"IT Park Uzbekistan","ru":"IT Park Uzbekistan"}', '{"uz":"Mahalliy va xorijiy IT kompaniyalar uchun texnologik park.","en":"Technology park for local and foreign IT companies.","ru":"Технологический парк для местных и зарубежных IT-компаний."}', 'https://www.it-park.uz', 'support', 60),
  ('it-park-ventures', 'IT Park Ventures', '{"uz":"IT Park Ventures","en":"IT Park Ventures","ru":"IT Park Ventures"}', '{"uz":"Texnologik startaplarga g‘oya bosqichidan boshlab investitsiya kirituvchi venchur fond.","en":"Venture fund investing in technology startups from the idea stage.","ru":"Венчурный фонд, инвестирующий в технологические стартапы начиная со стадии идеи."}', 'https://itparkventures.uz', 'venture_fund', 70),
  ('uzvc', 'UzVC', '{"uz":"UzVC","en":"UzVC","ru":"UzVC"}', '{"uz":"Venchur fondlarini qo‘llab-quvvatlovchi fondlar fondi.","en":"Fund of funds backing venture fund managers.","ru":"Фонд фондов, поддерживающий управляющих венчурными фондами."}', 'https://uzvc.uz', 'venture_fund', 80),
  ('aloqaventures', 'AloqaVentures', '{"uz":"AloqaVentures","en":"AloqaVentures","ru":"AloqaVentures"}', '{"uz":"Texnologik startaplarga investitsiya kirituvchi venchur fond.","en":"Venture fund investing in technology startups.","ru":"Венчурный фонд, инвестирующий в технологические стартапы."}', 'https://www.aloqaventures.com', 'venture_fund', 90),
  ('yoshlar-ventures', 'Yoshlar Ventures', '{"uz":"Yoshlar Ventures","en":"Yoshlar Ventures","ru":"Yoshlar Ventures"}', '{"uz":"Yosh ta’sischilar uchun venchur fond.","en":"Venture fund for young founders.","ru":"Венчурный фонд для молодых основателей."}', 'https://yoshlarventures.uz', 'venture_fund', 100),
  ('uzcombinator', 'UzCombinator', '{"uz":"UzCombinator","en":"UzCombinator","ru":"UzCombinator"}', '{"uz":"Toshkentdagi startap akseleratori.","en":"Startup accelerator in Tashkent.","ru":"Стартап-акселератор в Ташкенте."}', 'https://uzcombinator.uz', 'accelerator', 110),
  ('u-enter', 'U-ENTER', '{"uz":"U-ENTER innovatsiya markazi","en":"U-ENTER Innovation Center","ru":"Инновационный центр U-ENTER"}', '{"uz":"Innovatsion tadbirkorlik va startap ekotizimini rivojlantirish markazi.","en":"Center developing innovative entrepreneurship and the startup ecosystem.","ru":"Центр развития инновационного предпринимательства и стартап-экосистемы."}', 'https://www.u-enter.uz', 'accelerator', 120),
  ('startup-garage', 'Startup Garage', '{"uz":"Startup Garage","en":"Startup Garage","ru":"Startup Garage"}', '{"uz":"Startaplar uchun venchur studio.","en":"Venture studio for startups.","ru":"Венчурная студия для стартапов."}', 'https://startupgarage.uz', 'accelerator', 130),
  ('startupfactory', 'StartupFactory', '{"uz":"StartupFactory","en":"StartupFactory","ru":"StartupFactory"}', '{"uz":"Startaplar uchun akseleratsiya dasturlari va tanlovlar.","en":"Acceleration programs and competitions for startups.","ru":"Программы акселерации и конкурсы для стартапов."}', 'https://startupfactory.uz', 'accelerator', 140)
) as v (slug, short_name, name, description, website, category, sort_order)
where not exists (select 1 from public.ecosystem_organizations);

-- PostgREST learns about the new table at once.
notify pgrst, 'reload schema';
