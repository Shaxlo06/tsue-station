"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, requireUser } from "@/lib/auth/session";
import { runAction, type ActionResult } from "@/lib/actions";
import { rateLimit } from "@/lib/security/rate-limit";
import { ServiceError } from "@/lib/services/errors";
import { saveScores, setCompetitionApplicationStatus, submitCompetitionApplication } from "@/lib/services/competitions";
import { isLocale } from "@/lib/i18n/config";

export async function applyToCompetition(competitionId: string, locale: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireUser();
    if (form.get("website")) return; // honeypot
    if (!(await rateLimit("competition-apply", 5, 60_000))) throw new ServiceError("validation.rateLimited");
    await submitCompetitionApplication(actor, competitionId, form, isLocale(locale) ? locale : "uz");
    revalidatePath("/", "layout");
  }, "competition.sent");
}

export async function competitionStatusAction(applicationId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    await setCompetitionApplicationStatus(await requirePermission("content.manage"), applicationId, String(form.get("status") ?? ""));
    revalidatePath("/", "layout");
  }, "admin.saved");
}

export async function saveScoresAction(applicationId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    await saveScores(await requirePermission("content.manage"), applicationId, form);
    revalidatePath("/", "layout");
  }, "admin.saved");
}
