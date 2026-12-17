export const locales = ["uz", "ru", "en"] as const;
export type Locale = (typeof locales)[number];

export const categories = ["student", "staff", "researcher", "partner"] as const;
export type SurveyCategory = (typeof categories)[number];

export type LocalizedText = Record<Locale, string>;

export type SurveyQuestionDefinition = {
  key: string;
  category: SurveyCategory;
  position: number;
  answerType: "text" | "researcher_status";
  text: LocalizedText;
};

const q = (
  key: string,
  category: SurveyCategory,
  position: number,
  text: LocalizedText,
  answerType: SurveyQuestionDefinition["answerType"] = "text",
): SurveyQuestionDefinition => ({ key, category, position, answerType, text });

export const surveyQuestions: SurveyQuestionDefinition[] = [
  q("student_faculty", "student", 1, {
    uz: "Qaysi fakultetda tahsil olasiz?",
    ru: "На каком факультете вы учитесь?",
    en: "Which faculty do you study at?",
  }),
  q("student_group", "student", 2, {
    uz: "Guruhingizni kiriting.",
    ru: "Укажите вашу группу.",
    en: "Enter your group.",
  }),
  q("student_interests", "student", 3, {
    uz: "Qaysi soha va yo‘nalishlarga qiziqasiz?",
    ru: "Какие сферы и направления вас интересуют?",
    en: "Which fields and areas are you interested in?",
  }),
  q("student_skills", "student", 4, {
    uz: "Qanday bilim va amaliy ko‘nikmalarga egasiz?",
    ru: "Какими знаниями и практическими навыками вы обладаете?",
    en: "What knowledge and practical skills do you have?",
  }),
  q("student_idea", "student", 5, {
    uz: "Sizda innovatsion g‘oya yoki startap loyihasi bormi? Agar mavjud bo‘lsa, qisqacha bayon qiling.",
    ru: "Есть ли у вас инновационная идея или стартап-проект? Если да, кратко опишите.",
    en: "Do you have an innovative idea or startup project? If so, briefly describe it.",
  }),
  q("student_projects", "student", 6, {
    uz: "Qanday loyihalarda ishtirok etishni xohlaysiz?",
    ru: "В каких проектах вы хотели бы участвовать?",
    en: "What kinds of projects would you like to participate in?",
  }),
  q("student_future_product", "student", 7, {
    uz: "Kelajakda qanday loyiha yoki mahsulot yaratishni xohlaysiz?",
    ru: "Какой проект или продукт вы хотели бы создать в будущем?",
    en: "What kind of project or product would you like to create in the future?",
  }),
  q("student_support", "student", 8, {
    uz: "G‘oyalaringizni amalga oshirish uchun qanday yordamga ehtiyojingiz bor?",
    ru: "Какая помощь вам необходима для реализации ваших идей?",
    en: "What support do you need to implement your ideas?",
  }),
  q("student_opportunities", "student", 9, {
    uz: "Qanday qo‘shimcha imkoniyatlar, vositalar yoki sharoitlar yaratilishini taklif qilasiz?",
    ru: "Какие дополнительные возможности, инструменты или условия вы предлагаете создать?",
    en: "What additional opportunities, tools, or conditions would you suggest creating?",
  }),
  q("student_resources", "student", 10, {
    uz: "Loyihalar ustida ishlashingiz uchun qanday resurslar, imkoniyatlar va sharoitlar yaratilishini xohlaysiz?",
    ru: "Какие ресурсы, возможности и условия вы хотели бы получить для работы над проектами?",
    en: "What resources, opportunities, and conditions would you like to have for working on projects?",
  }),

  q(
    "researcher_status",
    "researcher",
    1,
    {
      uz: "Ilmiy maqomingizni tanlang.",
      ru: "Выберите ваш научный статус.",
      en: "Select your research status.",
    },
    "researcher_status",
  ),
  q("researcher_specialty", "researcher", 2, {
    uz: "Ixtisosligingizni kiriting.",
    ru: "Укажите вашу специальность.",
    en: "Enter your specialty.",
  }),
  q("researcher_product", "researcher", 3, {
    uz: "Qanday ilmiy mahsulot yoki innovatsion ishlanma yaratmoqchisiz?",
    ru: "Какой научный продукт или инновационную разработку вы хотите создать?",
    en: "What scientific product or innovative development would you like to create?",
  }),
  q("researcher_support", "researcher", 4, {
    uz: "Ilmiy loyihangizni ishlab chiqishda qanday yordam kerak?",
    ru: "Какая помощь вам нужна при разработке научного проекта?",
    en: "What support do you need to develop your research project?",
  }),
  q("researcher_implementation", "researcher", 5, {
    uz: "Ilmiy natijalaringizni qayerda amaliyotga joriy etmoqchisiz?",
    ru: "Где вы хотели бы внедрить результаты исследования на практике?",
    en: "Where would you like to implement your research results in practice?",
  }),
  q("researcher_commercialization", "researcher", 6, {
    uz: "Ilmiy ishlanmangizni tijoratlashtirish yoki unga investitsiya jalb qilishga ehtiyojingiz bormi?",
    ru: "Нуждаетесь ли вы в коммерциализации научной разработки или привлечении инвестиций?",
    en: "Do you need to commercialize your research development or attract investment for it?",
  }),
  q("researcher_opportunities", "researcher", 7, {
    uz: "Qanday qo‘shimcha imkoniyat va sharoitlar yaratilishini taklif qilasiz?",
    ru: "Какие дополнительные возможности и условия вы предлагаете создать?",
    en: "What additional opportunities and conditions would you suggest creating?",
  }),
  q("researcher_problems", "researcher", 8, {
    uz: "Ilmiy loyihangizda qanday muammolarga duch kelmoqdasiz?",
    ru: "С какими проблемами вы сталкиваетесь в своём научном проекте?",
    en: "What challenges are you facing in your research project?",
  }),
  q("researcher_collaboration", "researcher", 9, {
    uz: "Qanday mutaxassislar bilan hamkorlik qilmoqchisiz?",
    ru: "С какими специалистами вы хотели бы сотрудничать?",
    en: "What specialists would you like to collaborate with?",
  }),
  q("researcher_impact", "researcher", 10, {
    uz: "Ilmiy ishlanmangizdan qanday iqtisodiy yoki ijtimoiy natija kutmoqdasiz?",
    ru: "Какого экономического или социального результата вы ожидаете от своей научной разработки?",
    en: "What economic or social outcome do you expect from your research development?",
  }),

  q("staff_department", "staff", 1, {
    uz: "Qaysi kafedra yoki bo‘limda faoliyat yuritasiz?",
    ru: "На какой кафедре или в каком подразделении вы работаете?",
    en: "Which department or unit do you work in?",
  }),
  q("staff_expertise", "staff", 2, {
    uz: "Qaysi soha va yo‘nalishlarda tajribalisiz?",
    ru: "В каких сферах и направлениях у вас есть опыт?",
    en: "In which fields and areas do you have experience?",
  }),
  q("staff_improvements", "staff", 3, {
    uz: "Faoliyatingizni takomillashtirish bo‘yicha qanday takliflaringiz bor?",
    ru: "Какие у вас есть предложения по совершенствованию вашей деятельности?",
    en: "What suggestions do you have for improving your professional activities?",
  }),
  q("staff_innovation", "staff", 4, {
    uz: "Qanday innovatsion loyiha yoki mahsulot yaratmoqchisiz?",
    ru: "Какой инновационный проект или продукт вы хотите создать?",
    en: "What innovative project or product would you like to create?",
  }),
  q("staff_support", "staff", 5, {
    uz: "G‘oya va loyihalaringizni amalga oshirish uchun qanday yordam kerak?",
    ru: "Какая помощь нужна для реализации ваших идей и проектов?",
    en: "What support do you need to implement your ideas and projects?",
  }),
  q("staff_projects", "staff", 6, {
    uz: "Qanday loyihalarda ishlashni xohlaysiz?",
    ru: "Над какими проектами вы хотели бы работать?",
    en: "What kinds of projects would you like to work on?",
  }),
  q("staff_mentoring", "staff", 7, {
    uz: "Mentor yoki ekspert sifatida qaysi yo‘nalishlarda ishtirok eta olasiz?",
    ru: "В каких направлениях вы можете участвовать в качестве ментора или эксперта?",
    en: "In which areas can you participate as a mentor or expert?",
  }),
  q("staff_opportunities", "staff", 8, {
    uz: "Qanday qo‘shimcha imkoniyatlar, vositalar yoki sharoitlar yaratilishini taklif qilasiz?",
    ru: "Какие дополнительные возможности, инструменты или условия вы предлагаете создать?",
    en: "What additional opportunities, tools, or conditions would you suggest creating?",
  }),

  q("partner_name", "partner", 1, {
    uz: "Tashkilotingiz nomini kiriting.",
    ru: "Укажите название вашей организации.",
    en: "Enter the name of your organization.",
  }),
  q("partner_activity", "partner", 2, {
    uz: "Asosiy faoliyat yo‘nalishi qanday?",
    ru: "Каково основное направление деятельности вашей организации?",
    en: "What is your organization’s main area of activity?",
  }),
  q("partner_needs", "partner", 3, {
    uz: "Tashkilotingizda qanday innovatsion yechimlarga ehtiyoj mavjud?",
    ru: "Какие инновационные решения необходимы вашей организации?",
    en: "What innovative solutions does your organization need?",
  }),
  q("partner_product", "partner", 4, {
    uz: "Qanday loyiha yoki mahsulot ishlab chiqilishidan manfaatdorsiz?",
    ru: "В разработке какого проекта или продукта вы заинтересованы?",
    en: "What kind of project or product are you interested in developing?",
  }),
  q("partner_joint_projects", "partner", 5, {
    uz: "Universitet bilan qanday qo‘shma loyihalarni amalga oshirishni taklif qilasiz?",
    ru: "Какие совместные проекты с университетом вы предлагаете реализовать?",
    en: "What joint projects with the university would you propose implementing?",
  }),
  q("partner_involvement", "partner", 6, {
    uz: "Talabalar va ilmiy izlanuvchilarni qanday loyihalarga jalb qila olasiz?",
    ru: "К каким проектам вы можете привлечь студентов и исследователей?",
    en: "What projects could you involve students and researchers in?",
  }),
  q("partner_support_startups", "partner", 7, {
    uz: "Startap va innovatsion loyihalarni qo‘llab-quvvatlaysizmi?",
    ru: "Поддерживаете ли вы стартапы и инновационные проекты?",
    en: "Do you support startups and innovative projects?",
  }),
  q("partner_proposals", "partner", 8, {
    uz: "TSUE STATION bilan hamkorlik bo‘yicha qanday takliflaringiz bor?",
    ru: "Какие у вас есть предложения по сотрудничеству с TSUE STATION?",
    en: "What proposals do you have for cooperation with TSUE STATION?",
  }),
];

export const categoryLabels: Record<SurveyCategory, LocalizedText> = {
  student: { uz: "🎓 Talaba", ru: "🎓 Студент", en: "🎓 Student" },
  staff: {
    uz: "👨‍🏫 Professor-o‘qituvchi yoki xodim",
    ru: "👨‍🏫 Преподаватель или сотрудник",
    en: "👨‍🏫 Faculty member or staff",
  },
  researcher: { uz: "🔬 Ilmiy izlanuvchi", ru: "🔬 Исследователь", en: "🔬 Researcher" },
  partner: { uz: "🤝 Hamkor tashkilot", ru: "🤝 Партнёрская организация", en: "🤝 Partner organization" },
};

export const researcherStatuses = {
  trainee: { uz: "Stajyor-tadqiqotchi", ru: "Стажёр-исследователь", en: "Trainee researcher" },
  phd: { uz: "Tayanch doktorant (PhD)", ru: "Докторант базовой докторантуры (PhD)", en: "Doctoral student (PhD)" },
  dsc: { uz: "Doktorant (DSc)", ru: "Докторант (DSc)", en: "Doctoral student (DSc)" },
  independent_phd: { uz: "Mustaqil izlanuvchi (PhD)", ru: "Самостоятельный соискатель (PhD)", en: "Independent researcher (PhD)" },
  independent_dsc: { uz: "Mustaqil izlanuvchi (DSc)", ru: "Самостоятельный соискатель (DSc)", en: "Independent researcher (DSc)" },
} as const satisfies Record<string, LocalizedText>;

export type ResearcherStatus = keyof typeof researcherStatuses;

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function isCategory(value: string): value is SurveyCategory {
  return categories.includes(value as SurveyCategory);
}

export function isResearcherStatus(value: string): value is ResearcherStatus {
  return Object.hasOwn(researcherStatuses, value);
}

export function questionsFor(category: SurveyCategory) {
  return surveyQuestions.filter((question) => question.category === category).sort((a, b) => a.position - b.position);
}
