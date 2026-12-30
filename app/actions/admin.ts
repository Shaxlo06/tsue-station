"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/session";
import { runAction, type ActionResult } from "@/lib/actions";
import { addMilestone, assignExpert, assignMentor, changeApplicationStatus, changeProjectStage, setFeedbackVisibility, updateMilestoneStatus, updateProjectPublication } from "@/lib/services/workflow";
import { saveCriterion } from "@/lib/services/evaluations";
import { setUserActive, setUserRole } from "@/lib/services/users";
import { broadcast } from "@/lib/services/notifications";
import { forwardInvestmentRequest } from "@/lib/services/investors";
import { deleteResource, isHttpUrl, isServableImage, storeImage, moveStartup, saveResource, setStartupFlags, saveSection, saveSettings } from "@/lib/services/cms";
import { dispatchOutbox } from "@/lib/services/dispatch";
import { getResource } from "@/lib/admin/resources";
import { ServiceError } from "@/lib/services/errors";
import { deleteMedia, uploadMedia } from "@/lib/services/media";
import { APPLICATION_STATUSES, FOOTER_LINK_SLOTS, OPPORTUNITIES, PROJECT_STAGES, ROLES, type ApplicationStatus, type ProjectStage, type Role } from "@/lib/constants";
import { slugify } from "@/lib/utils";

const revalidateAll = () => revalidatePath("/", "layout");

export async function changeStatusAction(applicationId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("applications.review");
    const to = String(form.get("status") ?? "");
    if (!(APPLICATION_STATUSES as readonly string[]).includes(to)) throw new ServiceError("validation.invalid");
    await changeApplicationStatus(actor, applicationId, to as ApplicationStatus, String(form.get("comment") ?? "").trim() || null);
    revalidateAll();
  }, "admin.saved");
}

export async function changeStageAction(projectId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("projects.manage");
    const to = String(form.get("stage") ?? "");
    if (!(PROJECT_STAGES as readonly string[]).includes(to)) throw new ServiceError("validation.invalid");
    await changeProjectStage(actor, projectId, to as ProjectStage, String(form.get("comment") ?? "").trim() || null);
    revalidateAll();
  }, "admin.saved");
}

const URL_RE = /^(https?:\/\/|\/)[^\s]*$/i;
const publicationSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(80).transform((v) => slugify(v)).pipe(z.string().min(1, "validation.required")),
  tagline: z.string().trim().max(300).nullable(),
  description: z.string().trim().max(10000).nullable(),
  problem: z.string().trim().max(5000).nullable(),
  solution: z.string().trim().max(5000).nullable(),
  technology_direction: z.string().trim().max(200).nullable(),
  website: z.string().trim().max(500).regex(URL_RE, "validation.url").nullable(),
  logo_url: z.string().trim().max(500).regex(URL_RE, "validation.url").nullable(),
  achievements: z.array(z.string().max(300)).max(20),
  public_team: z.array(z.object({ name: z.string().max(200), role: z.string().max(200).optional() })).max(30),
  is_published: z.boolean(),
  is_featured: z.boolean(),
});

export async function publicationAction(projectId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("projects.publish");
    const s = (k: string) => {
      const v = String(form.get(k) ?? "").trim();
      return v ? v : null;
    };
    const lines = (k: string) => String(form.get(k) ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
    const v = publicationSchema.parse({
      name: String(form.get("name") ?? ""),
      slug: String(form.get("slug") ?? "") || String(form.get("name") ?? ""),
      tagline: s("tagline"), description: s("description"), problem: s("problem"), solution: s("solution"), technology_direction: s("technology_direction"), website: s("website"), logo_url: s("logo_url"),
      achievements: lines("achievements"),
      public_team: lines("public_team").map((l) => { const [name, role] = l.split("—").map((x) => x.trim()); return { name, role }; }),
      is_published: form.get("is_published") === "on",
      is_featured: form.get("is_featured") === "on",
    });
    await updateProjectPublication(actor, projectId, v);
    revalidateAll();
  }, "admin.saved");
}

export async function addMilestoneAction(projectId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("projects.manage");
    const v = z.object({ title: z.string().trim().min(2, "validation.required").max(300), due_date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/) }).parse({ title: form.get("title"), due_date: form.get("due_date") ?? "" });
    await addMilestone(actor, projectId, { title: v.title, due_date: v.due_date || null });
    revalidateAll();
  }, "admin.saved");
}

export async function milestoneStatusAction(milestoneId: string, status: "planned" | "in_progress" | "done"): Promise<ActionResult> {
  return runAction(async () => {
    await updateMilestoneStatus(await requirePermission("projects.manage"), milestoneId, status);
    revalidateAll();
  });
}

export async function assignExpertAction(applicationId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("applications.assign");
    await assignExpert(actor, applicationId, z.string().uuid("validation.required").parse(form.get("expert")));
    revalidateAll();
  }, "admin.saved");
}

export async function assignMentorAction(projectId: string, _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("mentorship.manage");
    await assignMentor(actor, projectId, z.string().uuid("validation.required").parse(form.get("mentor")));
    revalidateAll();
  }, "admin.saved");
}

export async function feedbackVisibilityAction(evaluationId: string, visible: boolean): Promise<ActionResult> {
  return runAction(async () => {
    await setFeedbackVisibility(await requirePermission("evaluations.manage"), evaluationId, visible);
    revalidateAll();
  });
}

export async function saveCriterionAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("evaluations.manage");
    const id = String(form.get("id") ?? "") || undefined;
    await saveCriterion(actor, {
      id,
      code: String(form.get("code") ?? ""),
      name: { uz: String(form.get("name.uz") ?? ""), en: String(form.get("name.en") ?? ""), ru: String(form.get("name.ru") ?? "") },
      max_points: Number(form.get("max_points")),
      sort_order: Number(form.get("sort_order") ?? 0),
      is_active: form.get("is_active") === "on",
    });
    revalidateAll();
  }, "admin.saved");
}

export async function setRoleAction(profileId: string, role: string, grant: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("users.manage_roles");
    if (!(ROLES as readonly string[]).includes(role)) throw new ServiceError("validation.invalid");
    await setUserRole(actor, profileId, role as Role, grant);
    revalidateAll();
  });
}

export async function setActiveAction(profileId: string, active: boolean): Promise<ActionResult> {
  return runAction(async () => {
    await setUserActive(await requirePermission("users.manage_roles"), profileId, active);
    revalidateAll();
  });
}

export async function broadcastAction(_: unknown, form: FormData): Promise<ActionResult<{ count: number }>> {
  return runAction(async () => {
    const actor = await requirePermission("notifications.send");
    const v = z
      .object({ role: z.enum(ROLES), title: z.string().trim().min(3, "validation.required").max(200), body: z.string().trim().min(3, "validation.required").max(2000), link: z.string().trim().max(300).regex(/^(\/[^\s]*)?$/, "validation.url") })
      .parse({ role: form.get("role"), title: form.get("title"), body: form.get("body"), link: form.get("link") ?? "" });
    return { count: await broadcast(actor, v) };
  }, "admin.saved");
}

export async function dispatchNowAction(): Promise<ActionResult> {
  return runAction(async () => {
    await requirePermission("integrations.manage");
    await dispatchOutbox(50);
    revalidateAll();
  }, "admin.saved");
}

export async function forwardRequestAction(requestId: string, decision: "forward" | "decline"): Promise<ActionResult> {
  return runAction(async () => {
    await forwardInvestmentRequest(await requirePermission("projects.manage"), requestId, decision);
    revalidateAll();
  });
}

export async function saveResourceAction(resourceKey: string, id: string | null, _: unknown, form: FormData): Promise<ActionResult<{ id: string }>> {
  const def = getResource(resourceKey);
  return runAction(async () => {
    if (!def) throw new ServiceError("validation.invalid", 404);
    const actor = await requirePermission(def.permission);
    const res = await saveResource(actor, def, id, form);
    if (!res.ok) {
      throw new ServiceError("validation.checkFields", 400, res.errors);
    }
    revalidateAll();
    return { id: res.id };
  }, "admin.saved");
}

export async function deleteResourceAction(resourceKey: string, id: string): Promise<ActionResult> {
  return runAction(async () => {
    const def = getResource(resourceKey);
    if (!def) throw new ServiceError("validation.invalid", 404);
    await deleteResource(await requirePermission(def.permission), def, id);
    revalidateAll();
  }, "admin.deleted");
}

export async function saveSettingsAction(key: "contact" | "social" | "seo" | "uploads", _: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("settings.manage");
    const value: Record<string, string | number> = {};
    for (const [k, v] of form.entries()) {
      if (k.startsWith("$") || k === "website" || typeof v !== "string") continue;
      value[k] = key === "uploads" ? Math.max(1, Math.min(50, Number(v) || 20)) : v.trim();
    }
    await saveSettings(actor, key, value);
    revalidateAll();
  }, "admin.saved");
}

export async function saveHeroAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("content.manage");
    const field = i18nField(form);
    await saveSection(actor, "hero", { title1: field("title1"), title2: field("title2"), text: field("text"), images: await sectionImages(form) }, sectionStatus(form));
    revalidateAll();
  }, "admin.saved");
}

const i18nField = (form: FormData) => (k: string) => Object.fromEntries((["uz", "en", "ru"] as const).map((l) => [l, String(form.get(`${k}.${l}`) ?? "").trim().slice(0, 1000)]));
const sectionStatus = (form: FormData) => (form.get("status") === "published" ? "published" : "draft");

/** Image addresses, one per line, plus an optional newly uploaded file. */
async function sectionImages(form: FormData) {
  const images = String(form.get("images") ?? "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 6);
  if (images.some((x) => !isServableImage(x))) throw new ServiceError("validation.imageHost");
  const file = form.get("file");
  if (file instanceof File && file.size) {
    const stored = await storeImage(file);
    if ("error" in stored) throw new ServiceError(stored.error);
    images.push(stored.url);
  }
  return images;
}

export async function saveIntroAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("content.manage");
    const field = i18nField(form);
    await saveSection(actor, "intro", { title: field("title"), text: field("text"), images: await sectionImages(form) }, sectionStatus(form));
    revalidateAll();
  }, "admin.saved");
}

export async function saveFooterAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("content.manage");
    const field = i18nField(form);
    const links = [];
    for (let i = 0; i < FOOTER_LINK_SLOTS; i++) {
      const url = String(form.get(`link${i}.url`) ?? "").trim();
      const label = field(`link${i}`);
      if (!url && !label.uz) continue;
      if (!label.uz) throw new ServiceError("validation.required");
      if (!/^\/(?!\/)[^\s]*$/.test(url) && !isHttpUrl(url)) throw new ServiceError("validation.url");
      links.push({ label, url });
    }
    await saveSection(actor, "footer", { text: field("text"), links }, "published");
    revalidateAll();
  }, "admin.saved");
}

const STARTUP_CHANGES = ["publish", "unpublish", "archive", "feature", "unfeature"] as const;
export async function startupFlagAction(id: string, change: (typeof STARTUP_CHANGES)[number]): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("projects.publish");
    if (!STARTUP_CHANGES.includes(change)) throw new ServiceError("validation.invalid");
    await setStartupFlags(actor, z.string().uuid().parse(id), change);
    revalidateAll();
  }, "admin.saved");
}

export async function moveStartupAction(id: string, direction: -1 | 1): Promise<ActionResult> {
  return runAction(async () => {
    await moveStartup(await requirePermission("projects.publish"), z.string().uuid().parse(id), direction === -1 ? -1 : 1);
    revalidateAll();
  }, "admin.saved");
}

export async function saveOpportunitiesAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requirePermission("content.manage");
    const state = z.enum(["available", "planned", "hidden"]);
    await saveSection(actor, "opportunities", Object.fromEntries(OPPORTUNITIES.map((k) => [k, state.parse(form.get(k))])), "published");
    revalidateAll();
  }, "admin.saved");
}

export async function uploadMediaAction(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) throw new ServiceError("validation.checkFields", 400, { file: "validation.required" });
    await uploadMedia(await requirePermission("content.manage"), file);
    revalidateAll();
  }, "admin.saved");
}

export async function deleteMediaAction(path: string): Promise<ActionResult> {
  return runAction(async () => {
    await deleteMedia(await requirePermission("content.manage"), path);
    revalidateAll();
  }, "admin.deleted");
}
