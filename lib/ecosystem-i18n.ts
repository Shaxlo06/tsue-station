import { tr, type I18nText } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/config";

/**
 * Descriptions of the ecosystem organizations in the languages that the table does not hold. A text entered in the admin
 * wins. The organizations' names are deliberately not here: official names are never translated by us, they fall back to a
 * language in which the organization itself uses them.
 */
const DESCRIPTIONS: Record<string, I18nText> = {
  "talim-va-ilm-fan-vazirligi": { "zh-Hans": "教育、科学与创新领域的国家政策。", kk: "Білім, ғылым және инновация саласындағы мемлекеттік саясат.", ky: "Билим берүү, илим жана инновация тармагындагы мамлекеттик саясат.", tg: "Сиёсати давлатӣ дар соҳаи таълим, илм ва инноватсия.", kaa: "Bilimlendiriw, ilim hám innovaciya tarawındaǵı mámleketlik siyasat." },
  "innovatsion-rivojlanish-agentligi": { "zh-Hans": "创新与科技发展，以及研发成果的商业化。", kk: "Инновациялық және ғылыми-технологиялық даму, әзірлемелерді коммерцияландыру.", ky: "Инновациялык жана илимий-технологиялык өнүгүү, иштеп чыгууларды коммерциялаштыруу.", tg: "Рушди инноватсионӣ ва илмию технологӣ, тиҷоратикунонии таҳияҳо.", kaa: "Innovaciyalıq hám ilimiy-texnologiyalıq rawajlanıw, islenbelerdi kommerciyalastırıw." },
  "raqamli-texnologiyalar-vazirligi": { "zh-Hans": "数字经济与信息技术领域的国家政策。", kk: "Цифрлық экономика және ақпараттық технологиялар саласындағы мемлекеттік саясат.", ky: "Санариптик экономика жана маалыматтык технологиялар тармагындагы мамлекеттик саясат.", tg: "Сиёсати давлатӣ дар соҳаи иқтисоди рақамӣ ва технологияҳои иттилоотӣ.", kaa: "Cifrlı ekonomika hám informaciyalıq texnologiyalar tarawındaǵı mámleketlik siyasat." },
  "yoshlar-ishlari-agentligi": { "zh-Hans": "支持青年倡议与创业。", kk: "Жастардың бастамалары мен кәсіпкерлігін қолдау.", ky: "Жаштардын демилгелерин жана ишкердигин колдоо.", tg: "Дастгирии ташаббусҳо ва соҳибкории ҷавонон.", kaa: "Jaslar baslamaların hám isbilermenligin qollap-quwatlaw." },
  "savdo-sanoat-palatasi": { "zh-Hans": "支持企业家并维护其利益。", kk: "Кәсіпкерлерді қолдау және олардың мүдделерін қорғау.", ky: "Ишкерлерди колдоо жана алардын кызыкчылыктарын коргоо.", tg: "Дастгирии соҳибкорон ва ҳимояи манфиатҳои онҳо.", kaa: "Isbilermenlerdi qollap-quwatlaw hám olardıń máplerin qorǵaw." },
  "it-park-uzbekistan": { "zh-Hans": "面向本地和外国 IT 企业的科技园。", kk: "Жергілікті және шетелдік IT компанияларға арналған технологиялық парк.", ky: "Жергиликтүү жана чет өлкөлүк IT компаниялар үчүн технологиялык парк.", tg: "Парки технологӣ барои ширкатҳои IT-и маҳаллӣ ва хориҷӣ.", kaa: "Jergilikli hám shet el IT kompaniyaları ushın texnologiyalıq park." },
  "it-park-ventures": { "zh-Hans": "从创意阶段起投资科技初创企业的风险投资基金。", kk: "Технологиялық стартаптарға идея кезеңінен бастап инвестиция салатын венчурлық қор.", ky: "Технологиялык стартаптарга идея баскычынан баштап инвестиция салган венчурдук фонд.", tg: "Фонди венчурӣ, ки ба стартапҳои технологӣ аз марҳилаи идея сармоя мегузорад.", kaa: "Texnologiyalıq startuplarǵa ideya basqıshınan baslap investiciya kirgizetuǵın venchur fond." },
  "uzvc": { "zh-Hans": "支持风险投资基金的母基金。", kk: "Венчурлық қорларды қолдайтын қорлар қоры.", ky: "Венчурдук фонддорду колдогон фонддор фонду.", tg: "Фонди фондҳо, ки фондҳои венчуриро дастгирӣ мекунад.", kaa: "Venchur fondların qollap-quwatlaytuǵın fondlar fondı." },
  "aloqaventures": { "zh-Hans": "投资科技初创企业的风险投资基金。", kk: "Технологиялық стартаптарға инвестиция салатын венчурлық қор.", ky: "Технологиялык стартаптарга инвестиция салган венчурдук фонд.", tg: "Фонди венчурӣ, ки ба стартапҳои технологӣ сармоя мегузорад.", kaa: "Texnologiyalıq startuplarǵa investiciya kirgizetuǵın venchur fond." },
  "yoshlar-ventures": { "zh-Hans": "面向青年创始人的风险投资基金。", kk: "Жас негізін қалаушыларға арналған венчурлық қор.", ky: "Жаш негиздөөчүлөр үчүн венчурдук фонд.", tg: "Фонди венчурӣ барои муассисони ҷавон.", kaa: "Jas tiykarın salıwshılar ushın venchur fond." },
  "uzcombinator": { "zh-Hans": "塔什干的创业加速器。", kk: "Ташкенттегі стартап-акселератор.", ky: "Ташкенттеги стартап-акселератор.", tg: "Акселератори стартапҳо дар Тошканд.", kaa: "Tashkenttegi startup akseleratorı." },
  "u-enter": { "zh-Hans": "发展创新创业与初创企业生态系统的中心。", kk: "Инновациялық кәсіпкерлік пен стартап экожүйесін дамыту орталығы.", ky: "Инновациялык ишкердикти жана стартап экосистемасын өнүктүрүү борбору.", tg: "Маркази рушди соҳибкории инноватсионӣ ва экосистемаи стартапҳо.", kaa: "Innovaciyalıq isbilermenlik hám startup ekosistemasın rawajlandırıw orayı." },
  "startup-garage": { "zh-Hans": "面向初创企业的创业工作室。", kk: "Стартаптарға арналған венчурлық студия.", ky: "Стартаптар үчүн венчурдук студия.", tg: "Студияи венчурӣ барои стартапҳо.", kaa: "Startuplar ushın venchur studiya." },
  "startupfactory": { "zh-Hans": "面向初创企业的加速计划与竞赛。", kk: "Стартаптарға арналған акселерация бағдарламалары мен байқаулар.", ky: "Стартаптар үчүн акселерация программалары жана сынактар.", tg: "Барномаҳои акселератсия ва озмунҳо барои стартапҳо.", kaa: "Startuplar ushın akseleraciya baǵdarlamaları hám tańlawlar." },
};

export function ecosystemDescription(slug: string, description: I18nText, locale: Locale): string {
  return (!description?.[locale]?.trim() && DESCRIPTIONS[slug]?.[locale]) || tr(description, locale);
}
