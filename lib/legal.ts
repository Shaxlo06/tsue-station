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
  "zh-Hans": {
    updated: "2026-12-17",
    sections: [
      { h: "1. 总则", p: ["本政策说明 TSUE STATION 平台（塔什干国立经济大学孵化中心）如何收集、存储和使用用户的个人数据。", "个人数据依照乌兹别克斯坦共和国《个人数据法》处理。"] },
      { h: "2. 收集哪些数据", p: ["账户数据：姓名、电子邮箱、电话、机构、院系、职位。", "申请数据：项目描述、团队、商业计划书和上传的文件。", "技术数据：登录时间和安全日志（密码绝不以明文保存）。"] },
      { h: "3. 用途", p: ["审核申请、专家评审、导师辅导和计划管理。", "通知申请状态。", "编制匿名统计数据和报告。"] },
      { h: "4. 保密与访问权限", p: ["申请文件保存在非公开存储中，仅授权工作人员、指定专家和申请人本人可通过短期有效的签名链接打开。", "项目信息仅在管理员单独批准的公开字段范围内发布。知识产权不会被自动披露。", "仅在申请人同意的情况下，才会向投资人提供项目信息。"] },
      { h: "5. 您的权利", p: ["您有权要求查看、更正和删除您的数据。请通过“联系我们”页面提交请求。"] },
      { h: "6. 变更", p: ["政策更新时，本页日期会随之更改。"] },
    ],
  },
  kk: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Жалпы ережелер", p: ["Бұл саясат TSUE STATION платформасы (Ташкент мемлекеттік экономика университетінің Инкубациялық орталығы) пайдаланушылардың жеке деректерін қалай жинайтынын, сақтайтынын және пайдаланатынын түсіндіреді.", "Жеке деректер Өзбекстан Республикасының «Дербес деректер туралы» заңына сәйкес өңделеді."] },
      { h: "2. Қандай деректер жиналады", p: ["Тіркелгі деректері: аты-жөні, электрондық пошта, телефон, ұйым, факультет, лауазым.", "Өтінім деректері: жоба сипаттамасы, команда, бизнес-жоспар және жүктелген құжаттар.", "Техникалық деректер: кіру уақыты және қауіпсіздік журналдары (құпиясөздер ешқашан ашық түрде сақталмайды)."] },
      { h: "3. Мақсаттар", p: ["Өтінімдерді қарау, сараптама, тәлімгерлік және бағдарламаларды басқару.", "Өтінім күйі туралы хабарлау.", "Иесіздендірілген статистика мен есептер дайындау."] },
      { h: "4. Құпиялық және қолжетімділік", p: ["Өтінім құжаттары жабық қоймада сақталады және тек уәкілетті қызметкерлерге, бекітілген сарапшыларға және өтінім берушінің өзіне қысқа мерзімді қол қойылған сілтеме арқылы ашылады.", "Жоба мәліметтері сайтта тек әкімші бөлек мақұлдаған ашық өрістер шегінде жарияланады. Зияткерлік меншік автоматты түрде жария етілмейді.", "Инвесторларға жоба мәліметтері тек өтінім берушінің келісімімен беріледі."] },
      { h: "5. Құқықтарыңыз", p: ["Сіз өз деректеріңізді көруді, түзетуді және жоюды сұрауға құқылысыз. Сұрауларды «Байланыс» беті арқылы жібере аласыз."] },
      { h: "6. Өзгерістер", p: ["Саясат жаңартылғанда осы беттегі күн өзгереді."] },
    ],
  },
  ky: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Жалпы жоболор", p: ["Бул саясат TSUE STATION платформасы (Ташкент мамлекеттик экономика университетинин Инкубациялык борбору) колдонуучулардын жеке маалыматтарын кантип чогултуп, сактап жана колдонорун түшүндүрөт.", "Жеке маалыматтар Өзбекстан Республикасынын «Жеке маалыматтар жөнүндө» мыйзамына ылайык иштетилет."] },
      { h: "2. Кандай маалыматтар чогултулат", p: ["Аккаунт маалыматтары: аты-жөнү, электрондук почта, телефон, уюм, факультет, кызматы.", "Арыз маалыматтары: долбоордун сүрөттөмөсү, команда, бизнес-план жана жүктөлгөн документтер.", "Техникалык маалыматтар: кирүү убактысы жана коопсуздук журналдары (сырсөздөр эч качан ачык түрдө сакталбайт)."] },
      { h: "3. Максаттар", p: ["Арыздарды кароо, экспертиза, менторлук жана программаларды башкаруу.", "Арыздын абалы жөнүндө кабарлоо.", "Анонимдештирилген статистика жана отчётторду даярдоо."] },
      { h: "4. Купуялык жана жеткиликтүүлүк", p: ["Арыздын документтери жабык сактагычта сакталат жана ыйгарым укуктуу кызматкерлерге, бекитилген эксперттерге жана арыз берүүчүнүн өзүнө гана кыска мөөнөттүү кол коюлган шилтеме аркылуу ачылат.", "Долбоордун маалыматтары сайтта администратор өзүнчө жактырган ачык талаалардын чегинде гана жарыяланат. Интеллектуалдык менчик автоматтык түрдө ачыкка чыгарылбайт.", "Инвесторлорго долбоордун маалыматтары арыз берүүчүнүн макулдугу менен гана берилет."] },
      { h: "5. Укуктарыңыз", p: ["Сиз өз маалыматтарыңызды көрүүнү, түзөтүүнү жана өчүрүүнү суроого укуктуусуз. Суроо-талаптарды «Байланыш» барагы аркылуу жөнөтө аласыз."] },
      { h: "6. Өзгөртүүлөр", p: ["Саясат жаңыртылганда бул барактагы күн өзгөрөт."] },
    ],
  },
  tg: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Муқаррароти умумӣ", p: ["Ин сиёсат мефаҳмонад, ки платформаи TSUE STATION (Маркази инкубатсионии Донишгоҳи давлатии иқтисодии Тошканд) маълумоти шахсии корбаронро чӣ гуна ҷамъ, нигоҳдорӣ ва истифода мебарад.", "Маълумоти шахсӣ мутобиқи Қонуни Ҷумҳурии Ӯзбекистон «Дар бораи маълумоти шахсӣ» коркард мешавад."] },
      { h: "2. Кадом маълумот ҷамъ карда мешавад", p: ["Маълумоти ҳисоб: ном, почтаи электронӣ, телефон, ташкилот, факултет, вазифа.", "Маълумоти ариза: тавсифи лоиҳа, даста, бизнес-нақша ва ҳуҷҷатҳои боршуда.", "Маълумоти техникӣ: вақти воридшавӣ ва журналҳои амният (рамзҳо ҳеҷ гоҳ ба таври кушода нигоҳ дошта намешаванд)."] },
      { h: "3. Мақсадҳо", p: ["Баррасии аризаҳо, экспертиза, менторӣ ва идоракунии барномаҳо.", "Огоҳонидан дар бораи ҳолати ариза.", "Таҳияи омор ва ҳисоботҳои беном."] },
      { h: "4. Махфият ва дастрасӣ", p: ["Ҳуҷҷатҳои ариза дар анбори пӯшида нигоҳ дошта мешаванд ва танҳо барои кормандони ваколатдор, экспертҳои таъиншуда ва худи аризадиҳанда тавассути пайванди имзошудаи кӯтоҳмуддат кушода мешаванд.", "Маълумоти лоиҳа дар сайт танҳо дар доираи майдонҳои кушодае, ки маъмур алоҳида тасдиқ кардааст, нашр мешавад. Моликияти зеҳнӣ ба таври худкор ошкор карда намешавад.", "Маълумоти лоиҳа ба сармоягузорон танҳо бо розигии аризадиҳанда дода мешавад."] },
      { h: "5. Ҳуқуқҳои шумо", p: ["Шумо ҳуқуқ доред дидан, ислоҳ ва нест кардани маълумоти худро талаб кунед. Дархостҳоро тавассути саҳифаи «Тамос» фиристода метавонед."] },
      { h: "6. Тағйирот", p: ["Ҳангоми навсозии сиёсат санаи ин саҳифа тағйир меёбад."] },
    ],
  },
  kaa: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Ulıwma qaǵıydalar", p: ["Bul siyasat TSUE STATION platforması (Tashkent mámleketlik ekonomika universitetiniń Inkubaciyalıq orayı) paydalanıwshılardıń jeke maǵlıwmatların qalay jıynaytuǵının, saqlaytuǵının hám paydalanatuǵının túsindiredi.", "Jeke maǵlıwmatlar Ózbekstan Respublikasınıń «Jeke maǵlıwmatlar haqqında»ǵı nızamına muwapıq qayta islenedi."] },
      { h: "2. Qanday maǵlıwmatlar jıynaladı", p: ["Akkaunt maǵlıwmatları: atı, elektron pochta, telefon, shólkem, fakultet, lawazım.", "Arza maǵlıwmatları: joybar táriypi, komanda, biznes-reje hám júklengen hújjetler.", "Texnikalıq maǵlıwmatlar: kiriw waqtı hám qáwipsizlik jurnalları (paroller hesh qashan ashıq túrde saqlanbaydı)."] },
      { h: "3. Maqsetler", p: ["Arzalardı kórip shıǵıw, ekspertiza, mentorlıq hám baǵdarlamalardı basqarıw.", "Arza jaǵdayı haqqında xabar beriw.", "Anonimlestirilgen statistika hám esabatlar tayarlaw."] },
      { h: "4. Qupıyalıq hám kiriw huqıqı", p: ["Arza hújjetleri jabıq saqlaw ornında saqlanadı hám tek wákillikli xızmetkerlerge, biriktirilgen ekspertlerge hám arza beriwshiniń ózine qısqa múddetli qol qoyılǵan silteme arqalı ashıladı.", "Joybar maǵlıwmatları saytta tek administrator bólek tastıyıqlaǵan ashıq maydanlar sheńberinde járiyalanadı. Intellektual menshik avtomatlı túrde ashıqlanbaydı.", "Investorlarǵa joybar maǵlıwmatları tek arza beriwshiniń razılıǵı menen beriledi."] },
      { h: "5. Huqıqlarıńız", p: ["Siz óz maǵlıwmatlarıńızdı kóriwdi, dúzetiwdi hám óshiriwdi sorawǵa haqılısız. Sorawlardı «Baylanıs» beti arqalı jiberiwińiz múmkin."] },
      { h: "6. Ózgerisler", p: ["Siyasat jańalanǵanda usı bettegi sáne ózgeredi."] },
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
  "zh-Hans": {
    updated: "2026-12-17",
    sections: [
      { h: "1. 平台的使用", p: ["TSUE STATION 是面向大学创新生态系统的数字平台。注册即表示您同意本条款。"] },
      { h: "2. 申请人的义务", p: ["所提供的信息应当真实、完整。", "上传的材料不得侵犯第三方的权利。"] },
      { h: "3. 知识产权", p: ["项目和科研成果的权利归申请人所有。中心仅为审核申请而使用。"] },
      { h: "4. 金融业务", p: ["平台不进行金融交易。融资协议由各方另行签订。"] },
      { h: "5. 责任限制", p: ["提交申请并不保证被计划录取或获得资金。"] },
    ],
  },
  kk: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Платформаны пайдалану", p: ["TSUE STATION — университеттің инновациялық экожүйесіне арналған цифрлық платформа. Тіркелу арқылы сіз осы шарттарға келісім бересіз."] },
      { h: "2. Өтінім берушінің міндеттері", p: ["Берілген мәліметтер дұрыс әрі толық болуы керек.", "Жүктелген материалдар үшінші тұлғалардың құқықтарын бұзбауы керек."] },
      { h: "3. Зияткерлік меншік", p: ["Жобалар мен ғылыми әзірлемелерге құқық өтінім берушіде қалады. Орталық оларды тек өтінімді қарау мақсатында пайдаланады."] },
      { h: "4. Қаржылық операциялар", p: ["Платформа қаржылық транзакциялар жасамайды. Қаржыландыру туралы келісімдер тараптар арасында бөлек рәсімделеді."] },
      { h: "5. Жауапкершілікті шектеу", p: ["Өтінім беру бағдарламаға қабылдануға немесе қаржыландыруға кепілдік бермейді."] },
    ],
  },
  ky: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Платформаны колдонуу", p: ["TSUE STATION — университеттин инновациялык экосистемасы үчүн санариптик платформа. Катталуу менен сиз ушул шарттарга макулдук бересиз."] },
      { h: "2. Арыз берүүчүнүн милдеттери", p: ["Берилген маалыматтар туура жана толук болушу керек.", "Жүктөлгөн материалдар үчүнчү жактардын укуктарын бузбашы керек."] },
      { h: "3. Интеллектуалдык менчик", p: ["Долбоорлорго жана илимий иштеп чыгууларга болгон укуктар арыз берүүчүдө калат. Борбор аларды арызды кароо максатында гана колдонот."] },
      { h: "4. Каржылык операциялар", p: ["Платформа каржылык транзакцияларды жүргүзбөйт. Каржылоо боюнча келишимдер тараптардын ортосунда өзүнчө түзүлөт."] },
      { h: "5. Жоопкерчиликти чектөө", p: ["Арыз берүү программага кабыл алууга же каржылоого кепилдик бербейт."] },
    ],
  },
  tg: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Истифодаи платформа", p: ["TSUE STATION — платформаи рақамӣ барои экосистемаи инноватсионии донишгоҳ аст. Бо гузаштан аз бақайдгирӣ шумо ба ин шартҳо розӣ мешавед."] },
      { h: "2. Уҳдадориҳои аризадиҳанда", p: ["Маълумоти пешниҳодшуда бояд дуруст ва пурра бошад.", "Маводи боршуда набояд ҳуқуқи шахсони сеюмро вайрон кунад."] },
      { h: "3. Моликияти зеҳнӣ", p: ["Ҳуқуқ ба лоиҳаҳо ва таҳияҳои илмӣ дар ихтиёри аризадиҳанда мемонад. Марказ онҳоро танҳо барои баррасии ариза истифода мебарад."] },
      { h: "4. Амалиёти молиявӣ", p: ["Платформа муомилоти молиявӣ анҷом намедиҳад. Созишномаҳои маблағгузорӣ байни тарафҳо алоҳида ба расмият дароварда мешаванд."] },
      { h: "5. Маҳдудияти масъулият", p: ["Додани ариза қабул ба барнома ё маблағгузориро кафолат намедиҳад."] },
    ],
  },
  kaa: {
    updated: "2026-12-17",
    sections: [
      { h: "1. Platformadan paydalanıw", p: ["TSUE STATION — universitettiń innovaciyalıq ekosisteması ushın cifrlı platforma. Dizimnen ótiw arqalı siz usı shártlerge razılıq bildiresiz."] },
      { h: "2. Arza beriwshiniń minnetlemeleri", p: ["Berilgen maǵlıwmatlar durıs hám tolıq bolıwı kerek.", "Júklengen materiallar úshinshi tárepler huqıqların buzbawı kerek."] },
      { h: "3. Intellektual menshik", p: ["Joybarlar hám ilimiy islenbelerge bolǵan huqıqlar arza beriwshide qaladı. Oray olardı tek arzanı kórip shıǵıw maqsetinde paydalanadı."] },
      { h: "4. Finanslıq operaciyalar", p: ["Platforma finanslıq tranzakciyalardı ámelge asırmaydı. Qarjılandırıw boyınsha kelisimler tárepler arasında bólek rásmiylestiriledi."] },
      { h: "5. Juwapkershilikti sheklew", p: ["Arza beriw baǵdarlamaǵa qabıl etiliwdi yamasa qarjılandırıwdı kepillemeydi."] },
    ],
  },
};
