"use server";

import { z } from "zod";
import { adminDb } from "@/lib/db";
import { rateLimit } from "@/lib/security/rate-limit";
import { runAction, type ActionResult } from "@/lib/actions";
import { ServiceError } from "@/lib/services/errors";
import { isLocale } from "@/lib/i18n/config";

const email = z.string().trim().toLowerCase().email("validation.email").max(200);

export async function subscribeNewsletter(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    if (form.get("website")) return; // honeypot
    if (!(await rateLimit("newsletter", 5, 60_000))) throw new ServiceError("validation.rateLimited");
    const value = email.parse(form.get("email"));
    const locale = String(form.get("locale") ?? "uz");
    const res = await adminDb().from("newsletter_subscribers").upsert({ email: value, locale: isLocale(locale) ? locale : "uz", consent_at: new Date().toISOString(), unsubscribed_at: null }, { onConflict: "email" });
    if (res.error) throw new ServiceError("validation.generic");
  }, "footer.subscribed");
}

const contactSchema = z.object({
  name: z.string().trim().min(2, "validation.required").max(200),
  email,
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().min(10, "validation.required").max(5000),
  consent: z.literal("on", { message: "validation.consent" }),
});

export async function sendContactMessage(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    if (form.get("website")) return;
    if (!(await rateLimit("contact", 3, 60_000))) throw new ServiceError("validation.rateLimited");
    const v = contactSchema.parse(Object.fromEntries(form));
    const res = await adminDb().from("contact_messages").insert({ name: v.name, email: v.email, subject: v.subject ?? null, message: v.message, status: "new" });
    if (res.error) throw new ServiceError("validation.generic");
  }, "forms.contactSent");
}

const registrationSchema = z.object({
  eventId: z.string().uuid(),
  full_name: z.string().trim().min(2, "validation.required").max(200),
  email,
  phone: z.string().trim().max(40).optional(),
  consent: z.literal("on", { message: "validation.consent" }),
});

export async function registerForEvent(_: unknown, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    if (form.get("website")) return;
    if (!(await rateLimit("event-registration", 5, 60_000))) throw new ServiceError("validation.rateLimited");
    const v = registrationSchema.parse(Object.fromEntries(form));
    const db = adminDb();
    const { data: event } = await db.from("events").select("id,status,registration_open,capacity,starts_at").eq("id", v.eventId).maybeSingle();
    const e = event as { status: string; registration_open: boolean; capacity: number | null; starts_at: string } | null;
    if (!e || e.status !== "published" || !e.registration_open || new Date(e.starts_at).getTime() < Date.now()) throw new ServiceError("pages.eventRegistrationClosed");
    if (e.capacity) {
      const { count } = await db.from("event_registrations").select("id", { count: "exact", head: true }).eq("event_id", v.eventId);
      if ((count ?? 0) >= e.capacity) throw new ServiceError("pages.eventRegistrationClosed");
    }
    const res = await db.from("event_registrations").insert({ event_id: v.eventId, full_name: v.full_name, email: v.email, phone: v.phone || null, profile_id: null });
    if (res.error && res.error.code !== "23505") throw new ServiceError("validation.generic");
  }, "common.registered");
}
