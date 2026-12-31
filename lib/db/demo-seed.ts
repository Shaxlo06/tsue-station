import { randomUUID } from "node:crypto";
import type { Row, Tables } from "./memory";
import { hashPassword } from "@/lib/security/password";
import { APPLICANT_CATEGORIES, INDUSTRIES, RESEARCHER_SUBTYPES, ROLES } from "@/lib/constants";
import { ECOSYSTEM_SEED } from "@/lib/ecosystem";
import uz from "@/messages/uz.json";
import en from "@/messages/en.json";
import ru from "@/messages/ru.json";

/**
 * LOCAL DEMO DATA ONLY. Every content record has is_demo=true and is shown with a DEMO badge.
 * Names are intentionally generic ("Namuna …") — no real people, partners, achievements or amounts.
 */
export const DEMO_PASSWORD = "Demo12345";
export const DEMO_ACCOUNTS: { email: string; role: (typeof ROLES)[number]; name: string }[] = [
  { email: "superadmin@demo.local", role: "super_admin", name: "Demo Super Admin" },
  { email: "admin@demo.local", role: "admin", name: "Demo Administrator" },
  { email: "manager@demo.local", role: "incubation_manager", name: "Demo Menejer" },
  { email: "expert@demo.local", role: "expert", name: "Demo Ekspert" },
  { email: "mentor@demo.local", role: "mentor", name: "Demo Mentor" },
  { email: "investor@demo.local", role: "investor", name: "Demo Investor" },
  { email: "partner@demo.local", role: "partner_representative", name: "Demo Hamkor vakili" },
  { email: "applicant@demo.local", role: "applicant", name: "Demo Arizachi" },
];

const now = () => new Date().toISOString();
const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const base = () => ({ id: randomUUID(), created_at: now(), updated_at: now() });
const t3 = (uzText: string, enText: string, ruText: string) => ({ uz: uzText, en: enText, ru: ruText });

export function buildDemoSeed(): Tables {
  const tables: Tables = {};
  const add = (table: string, row: Row) => {
    const full = { ...base(), ...row };
    (tables[table] ??= []).push(full);
    return full;
  };

  // reference data
  for (const code of ROLES) add("roles", { code, name_uz: uz.roles[code], name_en: en.roles[code], name_ru: ru.roles[code], is_privileged: ["super_admin", "admin", "incubation_manager"].includes(code) });
  APPLICANT_CATEGORIES.forEach((code, i) => add("applicant_categories", { code, name_uz: uz.categories[code], name_en: en.categories[code], name_ru: ru.categories[code], sort_order: i + 1 }));
  RESEARCHER_SUBTYPES.forEach((code, i) => add("researcher_subtypes", { code, name_uz: uz.researcherSubtypes[code], name_en: en.researcherSubtypes[code], name_ru: ru.researcherSubtypes[code], sort_order: i + 1 }));
  INDUSTRIES.forEach((code, i) => add("industries", { code, name_uz: uz.industries[code], name_en: en.industries[code], name_ru: ru.industries[code], sort_order: i + 1 }));
  const criteria: [string, ReturnType<typeof t3>, number][] = [
    ["innovation", t3("Innovatsionlik darajasi", "Innovation level", "Уровень инновационности"), 20],
    ["relevance", t3("Muammoning dolzarbligi", "Problem relevance", "Актуальность проблемы"), 15],
    ["market", t3("Bozor salohiyati", "Market potential", "Рыночный потенциал"), 15],
    ["feasibility", t3("Texnik amalga oshirish imkoniyati", "Technical feasibility", "Техническая реализуемость"), 15],
    ["economic", t3("Iqtisodiy samaradorlik", "Economic efficiency", "Экономическая эффективность"), 15],
    ["team", t3("Jamoa salohiyati", "Team capability", "Потенциал команды"), 10],
    ["scalability", t3("Kengaytirish va barqarorlik", "Scalability and sustainability", "Масштабируемость и устойчивость"), 10],
  ];
  criteria.forEach(([code, name, max], i) => add("evaluation_criteria", { code, name, max_points: max, sort_order: i + 1, is_active: true }));

  // users
  const hash = hashPassword(DEMO_PASSWORD);
  const users: Record<string, string> = {};
  for (const acc of DEMO_ACCOUNTS) {
    const id = randomUUID();
    users[acc.role] = id;
    add("demo_auth_users", { id, email: acc.email, password_hash: hash, verified_at: now() });
    add("profiles", {
      id,
      email: acc.email,
      full_name: acc.name,
      phone: null,
      applicant_category: acc.role === "applicant" ? "student" : null,
      researcher_subtype: null,
      organization_name: "TDIU",
      faculty: null,
      department: null,
      position: null,
      locale: "uz",
      avatar_url: null,
      is_active: true,
    });
    add("user_roles", { profile_id: id, role_code: "applicant", assigned_by: null });
    if (acc.role !== "applicant") add("user_roles", { profile_id: id, role_code: acc.role, assigned_by: null });
  }
  add("experts", { profile_id: users.expert, expertise: ["fintech", "ai"], bio: "Demo ekspert", is_active: true });

  // programs (proposed categories, labelled demo)
  const programDefs: [string, ReturnType<typeof t3>, string, "open" | "upcoming" | "closed"][] = [
    ["startup-incubation", t3("Startup inkubatsiya dasturi", "Startup Incubation Program", "Программа инкубации стартапов"), "incubation", "open"],
    ["startup-acceleration", t3("Startup akseleratsiya dasturi", "Startup Acceleration Program", "Программа акселерации стартапов"), "acceleration", "upcoming"],
    ["research-commercialization", t3("Ilmiy ishlanmalarni tijoratlashtirish dasturi", "Research Commercialization Program", "Программа коммерциализации научных разработок"), "research", "open"],
    ["ai-digital", t3("Sun’iy intellekt va raqamli texnologiyalar", "Artificial Intelligence and Digital Technologies", "Искусственный интеллект и цифровые технологии"), "ai", "upcoming"],
    ["fintech-digital-economy", t3("FinTech va raqamli iqtisodiyot", "FinTech and Digital Economy", "FinTech и цифровая экономика"), "fintech", "upcoming"],
    ["university-industry", t3("Universitet va sanoat hamkorligi", "University–Industry Collaboration", "Сотрудничество университета и индустрии"), "industry", "closed"],
    ["dual-education-innovation", t3("Dual ta’lim innovatsion dasturi", "Dual Education Innovation Program", "Инновационная программа дуального образования"), "dual", "upcoming"],
    ["women-entrepreneurship", t3("Ayollar tadbirkorligi dasturi", "Women Entrepreneurship Program", "Программа женского предпринимательства"), "women", "upcoming"],
    ["investment-readiness", t3("Investitsiyaga tayyorlash dasturi", "Investment Readiness Program", "Программа подготовки к инвестициям"), "investment", "upcoming"],
    ["green-economy", t3("Yashil iqtisodiyot va barqarorlik", "Green Economy and Sustainability", "Зелёная экономика и устойчивость"), "green", "upcoming"],
  ];
  const programs = programDefs.map(([slug, title, category, state], i) =>
    add("programs", {
      slug,
      title,
      summary: t3("Taklif etilayotgan dastur yo‘nalishi (demo tavsif).", "Proposed program track (demo description).", "Предлагаемое направление программы (демо-описание)."),
      description: t3(
        "Bu dastur toifasi taklif sifatida kiritilgan. Haqiqiy shartlar, muddatlar va tanlov tartibi administrator tomonidan tasdiqlangach e’lon qilinadi.",
        "This program category is a proposal. Real terms, dates and selection rules will be announced once approved by an administrator.",
        "Эта категория программы является предложением. Реальные условия, сроки и порядок отбора будут объявлены после утверждения администратором.",
      ),
      duration: t3("3–6 oy (taxminiy)", "3–6 months (indicative)", "3–6 месяцев (ориентировочно)"),
      audience: t3("Talabalar, xodimlar, izlanuvchilar", "Students, staff, researchers", "Студенты, сотрудники, исследователи"),
      cover_url: null,
      category,
      status: "published",
      publish_at: null,
      application_state: state,
      deadline: state === "open" ? daysFromNow(30 + i).slice(0, 10) : null,
      sort_order: i + 1,
      is_demo: true,
    }),
  );

  // projects (demo showcase)
  const projectDefs: [string, string, string, string, string][] = [
    ["Namuna FinScore", "fintech", "student", "mvp", "Kichik biznes uchun kredit skoringi prototipi (demo)."],
    ["Namuna EduPath", "edtech", "staff", "prototype", "Talabalar uchun individual ta’lim yo‘li tavsiyachisi (demo)."],
    ["Namuna AgroData", "data_analytics", "researcher", "pilot", "Hosildorlikni bashorat qiluvchi ilmiy model (demo)."],
    ["Namuna LogiRoute", "logistics", "partner", "incubation", "Yetkazib berish marshrutlarini optimallashtirish (demo)."],
    ["Namuna GreenMeter", "greentech", "student", "concept", "Energiya iste’molini kuzatish ilovasi (demo)."],
    ["Namuna SecureDoc", "cybersecurity", "researcher", "prototype", "Hujjatlar yaxlitligini tekshirish vositasi (demo)."],
  ];
  const projects = projectDefs.map(([name, industry, category, stage, tagline], i) =>
    add("projects", {
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      application_id: null,
      owner_id: null,
      name,
      tagline,
      description: `${tagline} Ushbu yozuv platforma ko‘rinishini sinash uchun yaratilgan namunaviy ma’lumot.`,
      problem: "Namunaviy muammo tavsifi.",
      solution: "Namunaviy yechim tavsifi.",
      industry_code: industry,
      applicant_category: category,
      stage,
      program_id: programs[i % 3].id,
      technology_direction: industry === "fintech" ? "Machine learning" : null,
      logo_url: null,
      cover_url: null,
      achievements: [],
      public_team: [{ name: "Namuna asoschi", role: "Founder" }],
      media_urls: [],
      website: null,
      year: 2026,
      is_published: true,
      is_featured: i < 5,
      published_at: daysFromNow(-i * 5),
      is_demo: true,
    }),
  );

  // applications for the demo applicant
  const applicant = users.applicant;
  const appBase = {
    applicant_id: applicant,
    applicant_category: "student",
    researcher_subtype: null,
    program_id: programs[0].id,
    full_name: "Demo Arizachi",
    phone: "+998 00 000 00 00",
    email: "applicant@demo.local",
    organization: "TDIU",
    faculty: "Raqamli iqtisodiyot",
    department: null,
    position: "Talaba",
    category_details: { degreeLevel: "bachelor", academicYear: "3", group: "DEMO-01" },
    project_category: "startup",
    industry_code: "fintech",
    summary: "Demo ariza: talabalar uchun moliyaviy savodxonlik ilovasi.",
    problem: "Talabalarning moliyaviy savodxonligi past.",
    solution: "Gamifikatsiyalangan mobil ilova.",
    target_audience: "Talabalar",
    innovation: "Mahalliy kontekstga moslashtirilgan kontent.",
    current_stage: "prototype",
    founder_name: "Demo Arizachi",
    team_members: [{ name: "Demo a’zo", role: "Dasturchi", experience: "2 yil" }],
    mentor_name: null,
    business_model: "Freemium",
    market_potential: "Universitet talabalari",
    implementation_plan: "6 oy ichida MVP",
    estimated_budget: 0,
    requested_funding: 0,
    expected_impact: "Moliyaviy savodxonlik oshadi",
    required_support: "Mentorlik",
    consent_accepted_at: now(),
    current_step: 6,
    submission_source: "web",
    external_submission_id: null,
    external_account_id: null,
    integration_status: null,
    revision_comment: null,
    final_score: null,
    project_id: null,
    is_demo: true,
  };
  const submitted = add("applications", { ...appBase, reference_no: "TS-2026-DEMO01", status: "submitted", project_name: "Demo MoliyaQuest", submitted_at: daysFromNow(-3) });
  add("applications", { ...appBase, reference_no: "TS-2026-DEMO02", status: "draft", project_name: "Demo qoralama loyiha", submitted_at: null, current_step: 2, consent_accepted_at: null });
  const reviewed = add("applications", { ...appBase, reference_no: "TS-2026-DEMO03", status: "expert_evaluation", project_name: "Demo CampusMarket", industry_code: "ecommerce", submitted_at: daysFromNow(-20) });
  add("evaluations", { application_id: reviewed.id, expert_id: users.expert, status: "assigned", conflict_of_interest: false, conflict_note: null, recommendation: null, comment: null, total_score: null, submitted_at: null, assigned_by: users.admin, feedback_visible: false });
  for (const app of [submitted, reviewed]) {
    add("project_status_history", { application_id: app.id, project_id: null, kind: "application_status", from_value: "draft", to_value: "submitted", changed_by: applicant, comment: null, notification_status: "sent" });
  }
  add("project_status_history", { application_id: reviewed.id, project_id: null, kind: "application_status", from_value: "submitted", to_value: "expert_evaluation", changed_by: users.admin, comment: null, notification_status: "sent" });
  add("notifications", { profile_id: applicant, type: "submitted", data: { project: "Demo MoliyaQuest", ref: "TS-2026-DEMO01" }, title: null, body: null, link: `/dashboard/projects/${submitted.id}`, read_at: null });

  // approved project owned by the applicant, with a mentor
  const ownedApp = add("applications", { ...appBase, reference_no: "TS-2026-DEMO04", status: "approved", project_name: "Demo StudyBuddy", industry_code: "edtech", submitted_at: daysFromNow(-60) });
  const owned = add("projects", { ...projects[1], id: randomUUID(), slug: "demo-studybuddy", name: "Demo StudyBuddy", application_id: ownedApp.id, owner_id: applicant, is_published: false, is_featured: false, stage: "incubation", tagline: "Demo loyiha (nashr etilmagan)" });
  (ownedApp as Row).project_id = owned.id;
  add("project_milestones", { project_id: owned.id, title: "MVP tayyorlash", description: null, due_date: daysFromNow(21).slice(0, 10), status: "in_progress", completed_at: null });

  const mentorDefs = [
    ["Namuna Mentor A", "Biznes strategiya", ["fintech", "saas"]],
    ["Namuna Mentor B", "Mahsulot boshqaruvi", ["edtech", "ai"]],
    ["Namuna Mentor C", "Texnologiyalar transferi", ["data_analytics", "greentech"]],
  ] as const;
  const mentors = mentorDefs.map(([name, position, expertise], i) =>
    add("mentors", {
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      profile_id: i === 0 ? users.mentor : null,
      full_name: name,
      photo_url: null,
      position,
      organization: "Demo tashkilot",
      expertise: [...expertise],
      experience: t3("Namunaviy tajriba tavsifi.", "Sample experience description.", "Пример описания опыта."),
      languages: ["uz", "ru", "en"],
      availability: "Haftada 2 soat (demo)",
      bio: t3("Bu demo mentor profili.", "This is a demo mentor profile.", "Это демо-профиль ментора."),
      email: "mentor@demo.local",
      phone: null,
      status: "published",
      publish_at: null,
      is_demo: true,
    }),
  );
  const assignment = add("mentor_assignments", { mentor_id: mentors[0].id, project_id: owned.id, assigned_by: users.admin, status: "active" });
  add("mentorship_sessions", { assignment_id: assignment.id, scheduled_at: daysFromNow(4), duration_min: 60, topic: "MVP rejasi", notes: null, status: "planned", created_by: users.mentor });
  add("mentorship_tasks", { assignment_id: assignment.id, title: "Mijozlar bilan 5 ta intervyu", description: null, due_date: daysFromNow(10).slice(0, 10), status: "open", created_by: users.mentor });

  add("investors", { slug: "namuna-venture", profile_id: users.investor, name: "Namuna Venture (demo)", investor_type: "venture", logo_url: null, description: t3("Demo investor profili.", "Demo investor profile.", "Демо-профиль инвестора."), industries: ["fintech", "ai"], stages: ["mvp", "pilot"], website: null, contact_email: "investor@demo.local", status: "published", publish_at: null, is_demo: true });
  const partnerCats = ["government", "bank", "it_company", "research_institute"] as const;
  partnerCats.forEach((category, i) =>
    add("partners", { slug: `namuna-hamkor-${i + 1}`, profile_id: i === 2 ? users.partner_representative : null, name: `Namuna hamkor ${i + 1}`, category, logo_url: null, website: null, description: t3("Demo hamkor.", "Demo partner.", "Демо-партнёр."), status: "published", publish_at: null, sort_order: i, is_demo: true }),
  );

  const eventDefs: [string, string, number][] = [
    ["hackathon", "Demo Hakaton: Raqamli iqtisodiyot", 14],
    ["masterclass", "Demo master-klass: Pitch tayyorlash", 7],
    ["demo_day", "Demo Day (namuna)", 45],
    ["seminar", "Demo seminar: Intellektual mulk", -20],
  ];
  eventDefs.forEach(([type, title, days], i) =>
    add("events", {
      slug: `demo-event-${i + 1}`,
      title: t3(title, title.replace("Demo", "Demo"), title),
      summary: t3("Namunaviy tadbir tavsifi.", "Sample event description.", "Пример описания мероприятия."),
      description: t3("Bu tadbir demo maqsadida yaratilgan va haqiqiy e’lon emas.", "This event is demo data and not a real announcement.", "Это демо-мероприятие, а не реальный анонс."),
      event_type: type,
      cover_url: null,
      location: "TDIU (demo)",
      starts_at: daysFromNow(days),
      ends_at: null,
      registration_open: days > 0,
      capacity: 100,
      status: "published",
      publish_at: null,
      is_demo: true,
    }),
  );
  add("competitions", { slug: "demo-startup-tanlovi", title: t3("Demo startup tanlovi", "Demo startup competition", "Демо-конкурс стартапов"), summary: t3("Namunaviy tanlov.", "Sample competition.", "Пример конкурса."), description: t3("Demo maqsadida.", "For demo purposes.", "Для демонстрации."), prize: t3("Mentorlik va inkubatsiya joyi (namuna)", "Mentorship and incubation seat (sample)", "Менторство и место в инкубаторе (пример)"), cover_url: null, registration_deadline: daysFromNow(25).slice(0, 10), starts_at: daysFromNow(30), ends_at: daysFromNow(32), status: "published", publish_at: null, is_demo: true });
  const newsDefs = ["Demo yangilik: platforma sinov rejimida", "Demo yangilik: arizalar qabuli namunasi", "Demo yangilik: mentorlik uchrashuvi namunasi"];
  newsDefs.forEach((title, i) =>
    add("news", {
      slug: `demo-news-${i + 1}`,
      title: t3(title, title.replace("Demo yangilik", "Demo news"), title.replace("Demo yangilik", "Демо-новость")),
      excerpt: t3("Bu namunaviy yangilik — haqiqiy voqea emas.", "This is sample news, not a real event.", "Это пример новости, а не реальное событие."),
      body: t3("Namunaviy matn. Haqiqiy yangiliklar administrator tomonidan qo‘shiladi.", "Sample text. Real news is added by administrators.", "Пример текста. Реальные новости добавляют администраторы."),
      cover_url: null,
      category: "announcement",
      published_at: daysFromNow(-i * 3),
      status: "published",
      publish_at: null,
      is_demo: true,
    }),
  );

  ECOSYSTEM_SEED.forEach((o, i) => add("ecosystem_organizations", { ...o, logo_url: null, sort_order: (i + 1) * 10, is_visible: true, is_confirmed_partner: false, status: "published", publish_at: null, is_demo: false }));
  add("site_settings", { key: "contact", value: { address: "", email: "", phone: "", mapUrl: "" } });
  add("site_settings", { key: "social", value: { telegram: "", instagram: "", linkedin: "", facebook: "", youtube: "" } });
  add("site_settings", { key: "seo", value: { title: "TSUE STATION", description: "" } });
  add("integration_settings", { provider: "telegram", enabled: false, config: {} });
  return tables;
}
