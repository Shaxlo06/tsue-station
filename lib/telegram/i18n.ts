import type { Locale, LocalizedText, SurveyCategory } from "@/lib/telegram/catalog";

type Copy = {
  categoryPrompt: string;
  askFullName: string;
  askPhone: string;
  sharePhone: string;
  invalidPhone: string;
  foreignContact: string;
  emptyAnswer: string;
  textRequired: string;
  useButtons: string;
  question: (current: number, total: number) => string;
  back: string;
  currentAnswerWillChange: string;
  reviewTitle: string;
  profileTitle: string;
  fullName: string;
  phone: string;
  language: string;
  category: string;
  answersTitle: string;
  consent: string;
  confirm: string;
  edit: string;
  editPrompt: string;
  editFullName: string;
  editPhone: string;
  editQuestion: (position: number) => string;
  editSaved: string;
  completed: string;
  alreadyCompleted: string;
  resume: string;
  genericError: string;
  unsupportedCommand: string;
};

export const copy: Record<Locale, Copy> = {
  uz: {
    categoryPrompt: "Siz qaysi toifaga mansubsiz?",
    askFullName: "Ismingiz va familiyangizni kiriting.",
    askPhone: "Telefon raqamingizni quyidagi tugma orqali jo‘nating yoki matn shaklida kiriting.",
    sharePhone: "📱 Telefon raqamni jo‘natish",
    invalidPhone: "Telefon raqami noto‘g‘ri. Masalan: +998901234567.",
    foreignContact: "Iltimos, faqat o‘zingizning Telegram kontaktingizni jo‘nating.",
    emptyAnswer: "Bo‘sh javob qabul qilinmaydi. Iltimos, javobingizni kiriting.",
    textRequired: "Iltimos, javobni matn shaklida yuboring.",
    useButtons: "Iltimos, quyidagi tugmalardan birini tanlang.",
    question: (current, total) => `${current}/${total}-savol`,
    back: "⬅️ Oldingi savol",
    currentAnswerWillChange: "Yangi javob avvalgi javob o‘rniga saqlanadi.",
    reviewTitle: "📋 Kiritilgan ma’lumotlar va javoblar",
    profileTitle: "Shaxsiy ma’lumotlar",
    fullName: "Ism va familiya",
    phone: "Telefon raqami",
    language: "Til",
    category: "Toifa",
    answersTitle: "So‘rovnoma javoblari",
    consent:
      "Shaxsiy ma’lumotlaringiz TSUE STATION tomonidan ushbu so‘rovnoma va keyingi hamkorlik maqsadlarida qayta ishlanishiga rozimisiz? “Tasdiqlash” tugmasini bosish orqali rozilik bildirasiz.",
    confirm: "✅ Tasdiqlash",
    edit: "✏️ Tahrirlash",
    editPrompt: "Qaysi ma’lumot yoki javobni tahrirlamoqchisiz?",
    editFullName: "👤 Ism va familiya",
    editPhone: "📱 Telefon raqami",
    editQuestion: (position) => `✏️ ${position}-savol`,
    editSaved: "O‘zgartirish saqlandi.",
    completed: "🎉 So‘rovnomada ishtirok etganingiz uchun tashakkur!\n\n🚀 G‘oya va takliflaringizni qo‘llab-quvvatlash, loyihalaringizni rivojlantirish va amalga oshirish bo‘yicha bizga murojaat qilishingiz mumkin.\n\n📞 <a href=\"tel:+998936897632\"><b>+998 93 689 76 32</b></a>\n\n🤝 Birgalikda innovatsion kelajakni yaratamiz!\n\n<b>TSUE STATION | Inkubatsion markaz</b>",
    alreadyCompleted: "So‘rovnomani avval yakunlagansiz.\n\n🎉 Ishtirokingiz uchun tashakkur!",
    resume: "To‘xtagan joyingizdan davom etamiz.",
    genericError: "Texnik xatolik yuz berdi. Iltimos, birozdan so‘ng /start ni qayta bosing.",
    unsupportedCommand: "Bu bosqichda ushbu komanda mavjud emas. Iltimos, so‘rovnomani davom ettiring.",
  },
  ru: {
    categoryPrompt: "К какой категории вы относитесь?",
    askFullName: "Введите ваше имя и фамилию.",
    askPhone: "Отправьте номер телефона с помощью кнопки ниже или введите его вручную.",
    sharePhone: "📱 Отправить номер телефона",
    invalidPhone: "Неверный номер телефона. Например: +998901234567.",
    foreignContact: "Пожалуйста, отправьте только свой контакт Telegram.",
    emptyAnswer: "Пустой ответ не принимается. Пожалуйста, введите ответ.",
    textRequired: "Пожалуйста, отправьте ответ в текстовом виде.",
    useButtons: "Пожалуйста, выберите один из вариантов ниже.",
    question: (current, total) => `Вопрос ${current}/${total}`,
    back: "⬅️ Предыдущий вопрос",
    currentAnswerWillChange: "Новый ответ заменит предыдущий.",
    reviewTitle: "📋 Введённые данные и ответы",
    profileTitle: "Личные данные",
    fullName: "Имя и фамилия",
    phone: "Номер телефона",
    language: "Язык",
    category: "Категория",
    answersTitle: "Ответы на вопросы",
    consent:
      "Согласны ли вы на обработку ваших персональных данных центром TSUE STATION в целях проведения этого опроса и дальнейшего сотрудничества? Нажимая «Подтвердить», вы выражаете своё согласие.",
    confirm: "✅ Подтвердить",
    edit: "✏️ Редактировать",
    editPrompt: "Какие данные или ответ вы хотите отредактировать?",
    editFullName: "👤 Имя и фамилия",
    editPhone: "📱 Номер телефона",
    editQuestion: (position) => `✏️ Вопрос ${position}`,
    editSaved: "Изменение сохранено.",
    completed: "🎉 Спасибо за участие в опросе!\n\n🚀 Вы можете обратиться к нам за поддержкой ваших идей и предложений, развитием и реализацией ваших проектов.\n\n📞 <a href=\"tel:+998936897632\"><b>+998 93 689 76 32</b></a>\n\n🤝 Вместе мы создаём инновационное будущее!\n\n<b>TSUE STATION | Инкубационный центр</b>",
    alreadyCompleted: "Вы уже завершили опрос.\n\n🎉 Спасибо за участие!",
    resume: "Продолжим с того места, где вы остановились.",
    genericError: "Произошла техническая ошибка. Пожалуйста, повторно нажмите /start чуть позже.",
    unsupportedCommand: "На этом этапе такая команда недоступна. Пожалуйста, продолжите опрос.",
  },
  en: {
    categoryPrompt: "Which category do you belong to?",
    askFullName: "Enter your first and last name.",
    askPhone: "Send your phone number using the button below or enter it manually.",
    sharePhone: "📱 Send phone number",
    invalidPhone: "The phone number is invalid. For example: +998901234567.",
    foreignContact: "Please send only your own Telegram contact.",
    emptyAnswer: "An empty answer cannot be accepted. Please enter your answer.",
    textRequired: "Please send your answer as text.",
    useButtons: "Please select one of the options below.",
    question: (current, total) => `Question ${current}/${total}`,
    back: "⬅️ Previous question",
    currentAnswerWillChange: "Your new answer will replace the previous one.",
    reviewTitle: "📋 Your information and answers",
    profileTitle: "Personal information",
    fullName: "First and last name",
    phone: "Phone number",
    language: "Language",
    category: "Category",
    answersTitle: "Survey answers",
    consent:
      "Do you consent to TSUE STATION processing your personal data for this survey and future cooperation? By selecting “Confirm”, you give your consent.",
    confirm: "✅ Confirm",
    edit: "✏️ Edit",
    editPrompt: "Which information or answer would you like to edit?",
    editFullName: "👤 First and last name",
    editPhone: "📱 Phone number",
    editQuestion: (position) => `✏️ Question ${position}`,
    editSaved: "The change has been saved.",
    completed: "🎉 Thank you for participating in the survey!\n\n🚀 You can contact us for support in developing and implementing your ideas, proposals, and projects.\n\n📞 <a href=\"tel:+998936897632\"><b>+998 93 689 76 32</b></a>\n\n🤝 Together, we create an innovative future!\n\n<b>TSUE STATION | Incubation Center</b>",
    alreadyCompleted: "You have already completed the survey.\n\n🎉 Thank you for participating!",
    resume: "Let’s continue where you left off.",
    genericError: "A technical error occurred. Please press /start again a little later.",
    unsupportedCommand: "This command is not available at this stage. Please continue the survey.",
  },
};

export const surveyIntroductions: Record<SurveyCategory, LocalizedText> = {
  student: {
    uz: "🎓 <b>Talabalar uchun so‘rovnoma</b>\n\nSizning qiziqishlaringiz, g‘oyalaringiz va takliflaringizni o‘rganish maqsadida quyidagi savollarga javob berishingizni so‘raymiz.",
    ru: "🎓 <b>Опрос для студентов</b>\n\nПросим вас ответить на следующие вопросы, чтобы изучить ваши интересы, идеи и предложения.",
    en: "🎓 <b>Student survey</b>\n\nPlease answer the following questions so we can learn about your interests, ideas, and suggestions.",
  },
  researcher: {
    uz: "🔬 <b>Ilmiy izlanuvchilar uchun so‘rovnoma</b>\n\nIlmiy ishlanmalaringizni rivojlantirish, amaliyotga joriy etish va tijoratlashtirishga ko‘maklashish maqsadida quyidagi savollarga javob berishingizni so‘raymiz.",
    ru: "🔬 <b>Опрос для исследователей</b>\n\nПросим вас ответить на следующие вопросы, чтобы содействовать развитию, практическому внедрению и коммерциализации ваших научных разработок.",
    en: "🔬 <b>Researcher survey</b>\n\nPlease answer the following questions so we can support the development, practical implementation, and commercialization of your research.",
  },
  staff: {
    uz: "👨‍🏫 <b>Professor-o‘qituvchilar va xodimlar uchun so‘rovnoma</b>\n\nKasbiy faoliyatingizni takomillashtirish, innovatsion g‘oyalaringiz va tashabbuslaringizni amalga oshirishga ko‘maklashish maqsadida quyidagi savollarga javob berishingizni so‘raymiz.",
    ru: "👨‍🏫 <b>Опрос для преподавателей и сотрудников</b>\n\nПросим вас ответить на следующие вопросы, чтобы содействовать совершенствованию вашей профессиональной деятельности и реализации инновационных идей и инициатив.",
    en: "👨‍🏫 <b>Faculty and staff survey</b>\n\nPlease answer the following questions so we can help improve your professional activities and support your innovative ideas and initiatives.",
  },
  partner: {
    uz: "🤝 <b>Hamkor tashkilotlar uchun so‘rovnoma</b>\n\nTashkilotingizning innovatsion ehtiyojlari va hamkorlik takliflarini o‘rganish hamda qo‘shma loyihalarni amalga oshirish maqsadida quyidagi savollarga javob berishingizni so‘raymiz.",
    ru: "🤝 <b>Опрос для партнёрских организаций</b>\n\nПросим вас ответить на следующие вопросы, чтобы изучить инновационные потребности и предложения вашей организации и реализовать совместные проекты.",
    en: "🤝 <b>Partner organization survey</b>\n\nPlease answer the following questions so we can understand your organization’s innovation needs and cooperation proposals and pursue joint projects.",
  },
};

export const languageNames: Record<Locale, string> = {
  uz: "O‘zbekcha",
  ru: "Русский",
  en: "English",
};
