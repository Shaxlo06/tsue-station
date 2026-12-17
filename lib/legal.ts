import type { Locale } from "@/lib/i18n/config";

type Doc = { updated: string; sections: { h: string; p: string[] }[] };

/** Baseline legal texts. Must be reviewed by the university's legal office before production. */
export const PRIVACY: Record<Locale, Doc> = {
  uz: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Umumiy qoidalar", p: ["Ushbu siyosat TSUE STATION platformasi (Toshkent davlat iqtisodiyot universiteti Inkubatsion markazi) foydalanuvchilarining shaxsiy ma’lumotlarini qanday yig‘ishi, saqlashi va ishlatishini tushuntiradi.", "Shaxsiy ma’lumotlar O‘zbekiston Respublikasining “Shaxsga doir ma’lumotlar to‘g‘risida”gi qonuniga muvofiq qayta ishlanadi."] },
      { h: "2. Qanday ma’lumotlar yig‘iladi", p: ["Hisob ma’lumotlari: ism, elektron pochta, telefon, tashkilot, fakultet, lavozim.", "Ariza ma’lumotlari: loyiha tavsifi, jamoa, biznes-reja va yuklangan hujjatlar.", "Texnik ma’lumotlar: kirish vaqti, xavfsizlik jurnallari (parollar hech qachon ochiq holda saqlanmaydi)."] },
      { h: "3. Maqsadlar", p: ["Arizalarni ko‘rib chiqish, ekspertiza, mentorlik va dasturlarni boshqarish.", "Ariza holati haqida xabar berish.", "Anonimlashtirilgan statistika va hisobotlar tayyorlash."] },
      { h: "4. Maxfiylik va kirish huquqi", p: ["Ariza hujjatlari yopiq omborda saqlanadi va faqat vakolatli xodimlar, biriktirilgan ekspertlar hamda arizachining o‘ziga qisqa muddatli imzolangan havola orqali ochiladi.", "Loyiha ma’lumotlari saytda faqat administrator alohida tasdiqlagan ommaviy maydonlar doirasida e’lon qilinadi. Intellektual mulk avtomatik oshkor etilmaydi.", "Investorlarga loyiha ma’lumotlari faqat arizachining roziligi bilan beriladi."] },
      { h: "5. Huquqlaringiz", p: ["Siz o‘z ma’lumotlaringizni ko‘rish, tuzatish va o‘chirishni so‘rash huquqiga egasiz. So‘rovlarni “Bog‘lanish” sahifasi orqali yuborishingiz mumkin."] },
      { h: "6. O‘zgarishlar", p: ["Siyosat yangilanganda ushbu sahifadagi sana o‘zgaradi."] },
    ],
  },
  en: {
    updated: "2026-12-17",
    sections: [
      { h: "1. General", p: ["This policy explains how the TSUE STATION platform (Incubation Center of Tashkent State University of Economics) collects, stores and uses personal data.", "Personal data is processed in accordance with the Law of the Republic of Uzbekistan “On Personal Data”."] },
      { h: "2. Data we collect", p: ["Account data: name, email, phone, organization, faculty, position.", "Application data: project description, team, business plan and uploaded documents.", "Technical data: sign-in times and security logs (passwords are never stored in plain text)."] },
      { h: "3. Purposes", p: ["Reviewing applications, expert evaluation, mentorship and program management.", "Notifying you about application status.", "Preparing anonymised statistics and reports."] },
      { h: "4. Confidentiality and access", p: ["Application documents are stored in a private bucket and opened only by authorised staff, assigned experts and the applicant via short-lived signed links.", "Project information is published only within public fields explicitly approved by an administrator. Intellectual property is never disclosed automatically.", "Project information is shared with investors only with the applicant’s consent."] },
      { h: "5. Your rights", p: ["You may request access to, correction or deletion of your data via the Contact page."] },
      { h: "6. Changes", p: ["The date on this page changes whenever the policy is updated."] },
    ],
  },
  ru: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Общие положения", p: ["Политика описывает, как платформа TSUE STATION (Инкубационный центр Ташкентского государственного экономического университета) собирает, хранит и использует персональные данные.", "Персональные данные обрабатываются в соответствии с Законом Республики Узбекистан «О персональных данных»."] },
      { h: "2. Какие данные собираются", p: ["Данные аккаунта: имя, email, телефон, организация, факультет, должность.", "Данные заявки: описание проекта, команда, бизнес-план и загруженные документы.", "Технические данные: время входа и журналы безопасности (пароли никогда не хранятся в открытом виде)."] },
      { h: "3. Цели", p: ["Рассмотрение заявок, экспертиза, менторство и управление программами.", "Уведомления о статусе заявки.", "Подготовка обезличенной статистики и отчётов."] },
      { h: "4. Конфиденциальность и доступ", p: ["Документы заявок хранятся в закрытом хранилище и открываются только уполномоченным сотрудникам, назначенным экспертам и самому заявителю по краткосрочным подписанным ссылкам.", "Сведения о проекте публикуются только в рамках публичных полей, отдельно утверждённых администратором. Интеллектуальная собственность автоматически не раскрывается.", "Инвесторам сведения о проекте передаются только с согласия заявителя."] },
      { h: "5. Ваши права", p: ["Вы можете запросить доступ, исправление или удаление своих данных через страницу «Контакты»."] },
      { h: "6. Изменения", p: ["При обновлении политики дата на этой странице изменяется."] },
    ],
  },
};

export const TERMS: Record<Locale, Doc> = {
  uz: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Platformadan foydalanish", p: ["TSUE STATION — universitet innovatsion ekotizimi uchun raqamli platforma. Ro‘yxatdan o‘tish orqali siz ushbu shartlarga rozilik bildirasiz."] },
      { h: "2. Arizachining majburiyatlari", p: ["Taqdim etilgan ma’lumotlar to‘g‘ri va to‘liq bo‘lishi kerak.", "Yuklangan materiallar uchinchi shaxslarning huquqlarini buzmasligi kerak."] },
      { h: "3. Intellektual mulk", p: ["Loyiha va ilmiy ishlanmalar ustidagi huquqlar arizachida qoladi. Markaz ularni faqat ariza ko‘rib chiqish maqsadida ishlatadi."] },
      { h: "4. Moliyaviy operatsiyalar", p: ["Platforma moliyaviy tranzaksiyalarni amalga oshirmaydi. Moliyalashtirish bo‘yicha kelishuvlar tomonlar o‘rtasida alohida rasmiylashtiriladi."] },
      { h: "5. Javobgarlikni cheklash", p: ["Ariza topshirish dasturga qabul qilinish yoki moliyalashtirish kafolati emas."] },
    ],
  },
  en: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Using the platform", p: ["TSUE STATION is a digital platform for the university innovation ecosystem. By registering you accept these terms."] },
      { h: "2. Applicant obligations", p: ["Information you provide must be accurate and complete.", "Uploaded materials must not infringe third-party rights."] },
      { h: "3. Intellectual property", p: ["Rights to projects and research remain with the applicant. The center uses them only to review applications."] },
      { h: "4. Financial operations", p: ["The platform does not process financial transactions. Funding agreements are formalised separately between the parties."] },
      { h: "5. Limitation", p: ["Submitting an application does not guarantee admission or funding."] },
    ],
  },
  ru: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Использование платформы", p: ["TSUE STATION — цифровая платформа университетской инновационной экосистемы. Регистрируясь, вы принимаете эти условия."] },
      { h: "2. Обязанности заявителя", p: ["Предоставляемые сведения должны быть достоверными и полными.", "Загружаемые материалы не должны нарушать права третьих лиц."] },
      { h: "3. Интеллектуальная собственность", p: ["Права на проекты и разработки остаются за заявителем. Центр использует их только для рассмотрения заявки."] },
      { h: "4. Финансовые операции", p: ["Платформа не проводит финансовых транзакций. Соглашения о финансировании оформляются сторонами отдельно."] },
      { h: "5. Ограничение ответственности", p: ["Подача заявки не гарантирует приём в программу или финансирование."] },
    ],
  },
};
