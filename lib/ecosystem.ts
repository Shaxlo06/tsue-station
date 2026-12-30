import type { EcosystemOrganization } from "@/lib/types";

export const ECOSYSTEM_CATEGORIES = ["government", "support", "venture_fund", "accelerator", "other"] as const;

type Seed = Pick<EcosystemOrganization, "slug" | "short_name" | "name" | "description" | "website" | "category">;

/**
 * Organizations of Uzbekistan's startup ecosystem. Names and websites were checked on the official sites on 2026-12-31.
 * They are not partners of TSUE STATION: is_confirmed_partner stays false until the administrator confirms an agreement.
 *
 * The same rows are inserted by the ecosystem_organizations migration (a test compares the two). This copy is shown only
 * while that table does not exist yet; afterwards the administrator owns the list.
 */
export const ECOSYSTEM_SEED: Seed[] = [
  {
    slug: "talim-va-ilm-fan-vazirligi", short_name: null, category: "government", website: "https://gov.uz/edu",
    name: { uz: "Ta’lim va ilm-fan vazirligi", en: "Ministry of Education and Science", ru: "Министерство образования и науки" },
    description: { uz: "Ta’lim, ilm-fan va innovatsiyalar sohasidagi davlat siyosati.", en: "State policy in education, science and innovation.", ru: "Государственная политика в сфере образования, науки и инноваций." },
  },
  {
    slug: "innovatsion-rivojlanish-agentligi", short_name: null, category: "government", website: "https://gov.uz/innovation",
    name: { uz: "Innovatsion rivojlanish agentligi", en: "Agency for Innovative Development", ru: "Агентство инновационного развития" },
    description: { uz: "Innovatsion va ilmiy-texnologik rivojlanish, ishlanmalarni tijoratlashtirish.", en: "Innovation, science and technology development, and commercialization of research.", ru: "Инновационное и научно-технологическое развитие, коммерциализация разработок." },
  },
  {
    slug: "raqamli-texnologiyalar-vazirligi", short_name: null, category: "government", website: "https://gov.uz/digital",
    name: { uz: "Raqamli texnologiyalar vazirligi", en: "Ministry of Digital Technologies", ru: "Министерство цифровых технологий" },
    description: { uz: "Raqamli iqtisodiyot va axborot texnologiyalari sohasidagi davlat siyosati.", en: "State policy in the digital economy and information technology.", ru: "Государственная политика в сфере цифровой экономики и информационных технологий." },
  },
  {
    slug: "yoshlar-ishlari-agentligi", short_name: null, category: "government", website: "https://gov.uz/yoshlar",
    name: { uz: "Yoshlar ishlari agentligi", en: "Youth Affairs Agency", ru: "Агентство по делам молодёжи" },
    description: { uz: "Yoshlar tashabbuslari va tadbirkorligini qo‘llab-quvvatlash.", en: "Support for youth initiatives and entrepreneurship.", ru: "Поддержка молодёжных инициатив и предпринимательства." },
  },
  {
    slug: "savdo-sanoat-palatasi", short_name: null, category: "support", website: "https://chamber.uz",
    name: { uz: "O‘zbekiston Savdo-sanoat palatasi", en: "Chamber of Commerce and Industry of Uzbekistan", ru: "Торгово-промышленная палата Узбекистана" },
    description: { uz: "Tadbirkorlarni qo‘llab-quvvatlash va ularning manfaatlarini himoya qilish.", en: "Supports businesses and represents their interests.", ru: "Поддержка предпринимателей и защита их интересов." },
  },
  {
    slug: "it-park-uzbekistan", short_name: "IT Park", category: "support", website: "https://www.it-park.uz",
    name: { uz: "IT Park Uzbekistan", en: "IT Park Uzbekistan", ru: "IT Park Uzbekistan" },
    description: { uz: "Mahalliy va xorijiy IT kompaniyalar uchun texnologik park.", en: "Technology park for local and foreign IT companies.", ru: "Технологический парк для местных и зарубежных IT-компаний." },
  },
  {
    slug: "it-park-ventures", short_name: "IT Park Ventures", category: "venture_fund", website: "https://itparkventures.uz",
    name: { uz: "IT Park Ventures", en: "IT Park Ventures", ru: "IT Park Ventures" },
    description: { uz: "Texnologik startaplarga g‘oya bosqichidan boshlab investitsiya kirituvchi venchur fond.", en: "Venture fund investing in technology startups from the idea stage.", ru: "Венчурный фонд, инвестирующий в технологические стартапы начиная со стадии идеи." },
  },
  {
    slug: "uzvc", short_name: "UzVC", category: "venture_fund", website: "https://uzvc.uz",
    name: { uz: "UzVC", en: "UzVC", ru: "UzVC" },
    description: { uz: "Venchur fondlarini qo‘llab-quvvatlovchi fondlar fondi.", en: "Fund of funds backing venture fund managers.", ru: "Фонд фондов, поддерживающий управляющих венчурными фондами." },
  },
  {
    slug: "aloqaventures", short_name: "AloqaVentures", category: "venture_fund", website: "https://www.aloqaventures.com",
    name: { uz: "AloqaVentures", en: "AloqaVentures", ru: "AloqaVentures" },
    description: { uz: "Texnologik startaplarga investitsiya kirituvchi venchur fond.", en: "Venture fund investing in technology startups.", ru: "Венчурный фонд, инвестирующий в технологические стартапы." },
  },
  {
    slug: "yoshlar-ventures", short_name: "Yoshlar Ventures", category: "venture_fund", website: "https://yoshlarventures.uz",
    name: { uz: "Yoshlar Ventures", en: "Yoshlar Ventures", ru: "Yoshlar Ventures" },
    description: { uz: "Yosh ta’sischilar uchun venchur fond.", en: "Venture fund for young founders.", ru: "Венчурный фонд для молодых основателей." },
  },
  {
    slug: "uzcombinator", short_name: "UzCombinator", category: "accelerator", website: "https://uzcombinator.uz",
    name: { uz: "UzCombinator", en: "UzCombinator", ru: "UzCombinator" },
    description: { uz: "Toshkentdagi startap akseleratori.", en: "Startup accelerator in Tashkent.", ru: "Стартап-акселератор в Ташкенте." },
  },
  {
    slug: "u-enter", short_name: "U-ENTER", category: "accelerator", website: "https://www.u-enter.uz",
    name: { uz: "U-ENTER innovatsiya markazi", en: "U-ENTER Innovation Center", ru: "Инновационный центр U-ENTER" },
    description: { uz: "Innovatsion tadbirkorlik va startap ekotizimini rivojlantirish markazi.", en: "Center developing innovative entrepreneurship and the startup ecosystem.", ru: "Центр развития инновационного предпринимательства и стартап-экосистемы." },
  },
  {
    slug: "startup-garage", short_name: "Startup Garage", category: "accelerator", website: "https://startupgarage.uz",
    name: { uz: "Startup Garage", en: "Startup Garage", ru: "Startup Garage" },
    description: { uz: "Startaplar uchun venchur studio.", en: "Venture studio for startups.", ru: "Венчурная студия для стартапов." },
  },
  {
    slug: "startupfactory", short_name: "StartupFactory", category: "accelerator", website: "https://startupfactory.uz",
    name: { uz: "StartupFactory", en: "StartupFactory", ru: "StartupFactory" },
    description: { uz: "Startaplar uchun akseleratsiya dasturlari va tanlovlar.", en: "Acceleration programs and competitions for startups.", ru: "Программы акселерации и конкурсы для стартапов." },
  },
];

/**
 * Official logos, taken unchanged from the organizations' own websites (IT Park: outsource.gov.uz, ministries: their pages on
 * gov.uz) on 2026-12-31. A logo uploaded by the administrator replaces the one here. `named` marks are bare symbols, so the
 * name is written next to them; `dark` ones exist only for dark backgrounds and keep one.
 */
export const ECOSYSTEM_LOGOS: Record<string, { src: string; width: number; height: number; named?: true; dark?: true }> = {
  "talim-va-ilm-fan-vazirligi": { src: "/ecosystem/talim-va-ilm-fan-vazirligi.webp", width: 204, height: 200, named: true },
  "innovatsion-rivojlanish-agentligi": { src: "/ecosystem/innovatsion-rivojlanish-agentligi.webp", width: 156, height: 200, named: true },
  "raqamli-texnologiyalar-vazirligi": { src: "/ecosystem/raqamli-texnologiyalar-vazirligi.webp", width: 200, height: 200, named: true },
  "yoshlar-ishlari-agentligi": { src: "/ecosystem/yoshlar-ishlari-agentligi.webp", width: 760, height: 180 },
  "savdo-sanoat-palatasi": { src: "/ecosystem/savdo-sanoat-palatasi.webp", width: 583, height: 200 },
  "it-park-uzbekistan": { src: "/ecosystem/it-park-uzbekistan.svg", width: 1993, height: 658 },
  "it-park-ventures": { src: "/ecosystem/it-park-ventures.webp", width: 188, height: 55 },
  uzvc: { src: "/ecosystem/uzvc.svg", width: 100, height: 32 },
  aloqaventures: { src: "/ecosystem/aloqaventures.svg", width: 142, height: 19, dark: true },
  "yoshlar-ventures": { src: "/ecosystem/yoshlar-ventures.webp", width: 189, height: 192, named: true },
  uzcombinator: { src: "/ecosystem/uzcombinator.webp", width: 484, height: 96 },
  "u-enter": { src: "/ecosystem/u-enter.webp", width: 1220, height: 200 },
  "startup-garage": { src: "/ecosystem/startup-garage.svg", width: 97, height: 29 },
  startupfactory: { src: "/ecosystem/startupfactory.svg", width: 310, height: 37 },
};

export function ecosystemFallback(): EcosystemOrganization[] {
  return ECOSYSTEM_SEED.map((o, i) => ({ ...o, id: o.slug, logo_url: null, sort_order: (i + 1) * 10, is_visible: true, is_confirmed_partner: false, status: "published", publish_at: null, is_demo: false, created_at: "", updated_at: "" }));
}
