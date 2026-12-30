-- TSUE STATION — reference data and safe initial configuration.
-- A migration rather than a seed file: sign-up needs the 'applicant' role to exist.
-- Contains NO fictional institutional claims: proposed programs are inserted as DRAFT and must be
-- reviewed and published by an administrator. Contact details and social links start EMPTY.

insert into public.roles (code, name_uz, name_en, name_ru, is_privileged) values
  ('super_admin','Super administrator','Super Admin','Суперадминистратор', true),
  ('admin','Administrator','Administrator','Администратор', true),
  ('incubation_manager','Inkubatsiya menejeri','Incubation Manager','Менеджер инкубации', true),
  ('expert','Ekspert','Expert','Эксперт', false),
  ('mentor','Mentor','Mentor','Ментор', false),
  ('investor','Investor','Investor','Инвестор', false),
  ('partner_representative','Hamkor vakili','Partner Representative','Представитель партнёра', false),
  ('applicant','Arizachi','Applicant','Заявитель', false)
on conflict (code) do nothing;

insert into public.applicant_categories (code, name_uz, name_en, name_ru, sort_order) values
  ('student','Talaba','Student','Студент',1),
  ('staff','Professor-o‘qituvchi yoki xodim','Faculty or staff','Преподаватель или сотрудник',2),
  ('researcher','Izlanuvchi','Researcher','Исследователь',3),
  ('partner','Hamkor tashkilot','Partner organization','Партнёрская организация',4)
on conflict (code) do nothing;

insert into public.researcher_subtypes (code, name_uz, name_en, name_ru, sort_order) values
  ('intern_researcher','Stajyor-tadqiqotchi','Intern researcher','Стажёр-исследователь',1),
  ('basic_doctoral_phd','Tayanch doktorant (PhD)','Doctoral student (PhD)','Базовый докторант (PhD)',2),
  ('doctoral_dsc','Doktorant (DSc)','Doctoral student (DSc)','Докторант (DSc)',3),
  ('independent_phd','Mustaqil izlanuvchi (PhD)','Independent researcher (PhD)','Самостоятельный соискатель (PhD)',4),
  ('independent_dsc','Mustaqil izlanuvchi (DSc)','Independent researcher (DSc)','Самостоятельный соискатель (DSc)',5),
  ('other','Boshqa tadqiqotchi','Other researcher','Другой исследователь',6)
on conflict (code) do nothing;

insert into public.industries (code, name_uz, name_en, name_ru, sort_order) values
  ('ai','Sun’iy intellekt','Artificial Intelligence','Искусственный интеллект',1),
  ('fintech','FinTech','FinTech','FinTech',2),
  ('edtech','EdTech','EdTech','EdTech',3),
  ('logistics','Logistika','Logistics','Логистика',4),
  ('ecommerce','Elektron tijorat','E-commerce','Электронная коммерция',5),
  ('cybersecurity','Kiberxavfsizlik','Cybersecurity','Кибербезопасность',6),
  ('healthtech','HealthTech','HealthTech','HealthTech',7),
  ('greentech','GreenTech','GreenTech','GreenTech',8),
  ('digital_economy','Raqamli iqtisodiyot','Digital Economy','Цифровая экономика',9),
  ('saas','SaaS','SaaS','SaaS',10),
  ('data_analytics','Ma’lumotlar tahlili','Data Analytics','Анализ данных',11),
  ('other','Boshqa','Other','Другое',12)
on conflict (code) do nothing;

insert into public.evaluation_criteria (code, name, max_points, sort_order) values
  ('innovation', '{"uz":"Innovatsionlik darajasi","en":"Innovation level","ru":"Уровень инновационности"}', 20, 1),
  ('relevance', '{"uz":"Muammoning dolzarbligi","en":"Problem relevance","ru":"Актуальность проблемы"}', 15, 2),
  ('market', '{"uz":"Bozor salohiyati","en":"Market potential","ru":"Рыночный потенциал"}', 15, 3),
  ('feasibility', '{"uz":"Texnik amalga oshirish imkoniyati","en":"Technical feasibility","ru":"Техническая реализуемость"}', 15, 4),
  ('economic', '{"uz":"Iqtisodiy samaradorlik","en":"Economic efficiency","ru":"Экономическая эффективность"}', 15, 5),
  ('team', '{"uz":"Jamoa salohiyati","en":"Team capability","ru":"Потенциал команды"}', 10, 6),
  ('scalability', '{"uz":"Kengaytirish va barqarorlik","en":"Scalability and sustainability","ru":"Масштабируемость и устойчивость"}', 10, 7)
on conflict (code) do nothing;

-- Proposed program categories (NOT confirmed active programs) — inserted as drafts.
insert into public.programs (slug, title, summary, category, status, application_state, sort_order) values
  ('startup-incubation', '{"uz":"Startap inkubatsiya dasturi","en":"Startup Incubation Program","ru":"Программа инкубации стартапов"}', '{"uz":"G‘oya va dastlabki bosqichdagi jamoalar uchun.","en":"For idea and early-stage teams.","ru":"Для команд на стадии идеи и ранних стадиях."}', 'incubation', 'draft', 'upcoming', 1),
  ('startup-acceleration', '{"uz":"Startap akseleratsiya dasturi","en":"Startup Acceleration Program","ru":"Программа акселерации стартапов"}', '{"uz":"MVP va birinchi mijozlarga ega jamoalar uchun.","en":"For teams with an MVP and first customers.","ru":"Для команд с MVP и первыми клиентами."}', 'acceleration', 'draft', 'upcoming', 2),
  ('research-commercialization', '{"uz":"Ilmiy ishlanmalarni tijoratlashtirish dasturi","en":"Research Commercialization Program","ru":"Программа коммерциализации научных разработок"}', '{"uz":"Tadqiqot natijalarini bozorga olib chiqish.","en":"Bringing research results to market.","ru":"Вывод результатов исследований на рынок."}', 'research', 'draft', 'upcoming', 3),
  ('ai-digital', '{"uz":"Sun’iy intellekt va raqamli texnologiyalar","en":"Artificial Intelligence and Digital Technologies","ru":"Искусственный интеллект и цифровые технологии"}', '{"uz":"AI va raqamli mahsulotlar yo‘nalishi.","en":"AI and digital product track.","ru":"Направление AI и цифровых продуктов."}', 'ai', 'draft', 'upcoming', 4),
  ('fintech-digital-economy', '{"uz":"FinTech va raqamli iqtisodiyot","en":"FinTech and Digital Economy","ru":"FinTech и цифровая экономика"}', '{"uz":"Moliyaviy texnologiyalar yo‘nalishi.","en":"Financial technology track.","ru":"Направление финансовых технологий."}', 'fintech', 'draft', 'upcoming', 5),
  ('university-industry', '{"uz":"Universitet va sanoat hamkorligi","en":"University–Industry Collaboration","ru":"Сотрудничество университета и индустрии"}', '{"uz":"Hamkorlar muammolariga qo‘shma yechimlar.","en":"Joint solutions to partner challenges.","ru":"Совместные решения задач партнёров."}', 'industry', 'draft', 'upcoming', 6),
  ('dual-education-innovation', '{"uz":"Dual ta’lim innovatsion dasturi","en":"Dual Education Innovation Program","ru":"Инновационная программа дуального образования"}', '{"uz":"Ta’lim va amaliyotni birlashtirish.","en":"Combining study and practice.","ru":"Сочетание обучения и практики."}', 'dual', 'draft', 'upcoming', 7),
  ('women-entrepreneurship', '{"uz":"Ayollar tadbirkorligi dasturi","en":"Women Entrepreneurship Program","ru":"Программа женского предпринимательства"}', '{"uz":"Ayollar boshchiligidagi loyihalarni qo‘llab-quvvatlash.","en":"Supporting women-led projects.","ru":"Поддержка проектов под руководством женщин."}', 'women', 'draft', 'upcoming', 8),
  ('investment-readiness', '{"uz":"Investitsiyaga tayyorlash dasturi","en":"Investment Readiness Program","ru":"Программа подготовки к инвестициям"}', '{"uz":"Investor bilan muzokaraga tayyorgarlik.","en":"Preparing for investor conversations.","ru":"Подготовка к переговорам с инвесторами."}', 'investment', 'draft', 'upcoming', 9),
  ('green-economy', '{"uz":"Yashil iqtisodiyot va barqarorlik","en":"Green Economy and Sustainability","ru":"Зелёная экономика и устойчивость"}', '{"uz":"Ekologik va barqaror yechimlar.","en":"Environmental and sustainable solutions.","ru":"Экологичные и устойчивые решения."}', 'green', 'draft', 'upcoming', 10)
on conflict (slug) do nothing;

insert into public.site_settings (key, value) values
  ('contact', '{"address":"","email":"","phone":"","mapUrl":""}'),
  ('social', '{"telegram":"","instagram":"","linkedin":"","facebook":"","youtube":""}'),
  ('seo', '{"title":"TSUE STATION","description":""}'),
  ('uploads', '{"maxMb":20}')
on conflict (key) do nothing;

insert into public.integration_settings (provider, enabled, config) values ('telegram', false, '{}')
on conflict (provider) do nothing;
