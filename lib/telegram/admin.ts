import "server-only";
import ExcelJS from "exceljs";
import type { SurveyCategory } from "@/lib/telegram/catalog";
import { getAdminStats, getCompletedSurveyExport } from "@/lib/telegram/repository";
import type { InlineKeyboardMarkup } from "@/lib/telegram/types";

export const adminKeyboard: InlineKeyboardMarkup = {
  inline_keyboard: [
    [{ text: "📊 Umumiy statistika", callback_data: "admin:stats" }],
    [{ text: "📥 Excel hisobotni yuklab olish", callback_data: "admin:excel" }],
  ],
};

export async function adminStatisticsText() {
  const stats = await getAdminStats();
  return [
    "📊 <b>TSUE STATION statistikasi</b>",
    "",
    `Jami foydalanuvchilar: <b>${stats.total}</b>`,
    `🎓 Talabalar: <b>${stats.categories.student}</b>`,
    `🔬 Ilmiy izlanuvchilar: <b>${stats.categories.researcher}</b>`,
    `👨‍🏫 Professor-o‘qituvchilar va xodimlar: <b>${stats.categories.staff}</b>`,
    `🤝 Hamkor tashkilotlar: <b>${stats.categories.partner}</b>`,
    "",
    `✅ Yakunlangan: <b>${stats.completed}</b>`,
    `⏳ Davom etayotgan: <b>${stats.inProgress}</b>`,
  ].join("\n");
}

const sheets: Array<{ category: SurveyCategory; name: string; color: string }> = [
  { category: "student", name: "Talabalar", color: "FF70AD47" },
  { category: "researcher", name: "Ilmiy izlanuvchilar", color: "FF7030A0" },
  { category: "staff", name: "Professor-o‘qituvchilar va xodimlar", color: "FF5B9BD5" },
  { category: "partner", name: "Hamkor tashkilotlar", color: "FFFFC000" },
];

export async function createAdminWorkbook(): Promise<Buffer> {
  const { users, responses, questions } = await getCompletedSurveyExport();
  const responseMap = new Map(responses.map((item) => [`${item.user_id}:${item.question_id}`, item.response_text]));
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TSUE STATION";

  for (const config of sheets) {
    const categoryQuestions = questions.filter((item) => item.category === config.category).sort((a, b) => a.position - b.position);
    const worksheet = workbook.addWorksheet(config.name, { views: [{ state: "frozen", ySplit: 1 }] });
    const headers = ["T/r", "Ism-familiya", "Telefon raqami", "Telegram username", ...categoryQuestions.map((q) => q.prompt_uz), "Sana"];
    worksheet.addRow(headers);
    const categoryUsers = users.filter((item) => item.user_category === config.category);
    categoryUsers.forEach((user, index) => {
      worksheet.addRow([
        index + 1,
        user.full_name ?? "",
        user.phone ?? "",
        user.telegram_username ? `@${user.telegram_username}` : "",
        ...categoryQuestions.map((question) => responseMap.get(`${user.id}:${question.id}`) ?? ""),
        user.completed_at ? new Date(user.completed_at).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" }) : "",
      ]);
    });

    worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
    worksheet.columns.forEach((column, index) => {
      column.width = index === 0 ? 7 : index < 4 ? 22 : index === headers.length - 1 ? 20 : 38;
    });
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
        cell.font = { name: "Times New Roman", size: 12, bold: rowNumber === 1 };
        cell.alignment = { vertical: "top", horizontal: rowNumber === 1 ? "center" : "left", wrapText: true };
        cell.border = {
          top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" },
        };
        if (rowNumber === 1) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: config.color } };
        if (rowNumber > 1 && (columnNumber === 3 || (columnNumber >= 5 && columnNumber < headers.length))) cell.numFmt = "@";
      });
    });
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export function adminReportFilename(date = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(date);
  return `TSUE_STATION_Hisobot_${day}.xlsx`;
}
