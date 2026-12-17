import "server-only";
import { listPrograms } from "./content";
import { tr } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/config";
import { effectiveMaxUploadMb } from "./upload-limits";

/** Programs selectable in the application form: published and not closed. */
export async function wizardOptions(locale: Locale) {
  const programs = (await listPrograms()).filter((p) => p.application_state !== "closed").map((p) => ({ id: p.id, title: tr(p.title, locale) }));
  return { programs, maxMb: await effectiveMaxUploadMb() };
}
