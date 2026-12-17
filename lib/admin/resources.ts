import { CONTENT_STATUSES, EVENT_TYPES, INDUSTRIES, PARTNER_CATEGORIES, PROGRAM_APPLICATION_STATES, PROJECT_STAGES } from "@/lib/constants";
import type { Permission } from "@/lib/auth/permissions";

/**
 * Declarative admin CRUD resources. One generic list/form/action implementation serves every
 * content module (programs, events, news, partners, mentors, investors, funding, ...).
 * Client-safe: contains no server code.
 */
export type FieldType = "text" | "textarea" | "i18n" | "i18n-textarea" | "select" | "tags" | "date" | "datetime" | "number" | "boolean" | "image" | "slug" | "project" | "email" | "url";

export interface FieldDef {
  name: string;
  label: string; // i18n key or literal
  type: FieldType;
  required?: boolean;
  options?: readonly string[];
  optionsPrefix?: string; // i18n prefix for option labels
  help?: string;
  slugFrom?: string;
  private?: boolean; // never shown publicly (marked in UI)
}

export interface ResourceDef {
  key: string;
  table: string;
  title: string; // i18n key
  permission: Permission;
  fields: FieldDef[];
  list: string[]; // field names shown in table
  titleField: string;
  orderBy: { col: string; ascending: boolean };
  filter?: { col: string; value: string };
  readOnly?: boolean;
  allowCreate?: boolean;
  searchCols?: string[];
}

const status: FieldDef = { name: "status", label: "common.status", type: "select", options: CONTENT_STATUSES, optionsPrefix: "contentStatus", required: true };
const publishAt: FieldDef = { name: "publish_at", label: "Publish at (scheduled)", type: "datetime" };

export const RESOURCES: Record<string, ResourceDef> = {
  programs: {
    key: "programs",
    table: "programs",
    title: "admin.menu.programs",
    permission: "content.manage",
    titleField: "title",
    orderBy: { col: "sort_order", ascending: true },
    list: ["title", "application_state", "deadline", "status"],
    fields: [
      { name: "title", label: "Title", type: "i18n", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "title", required: true },
      { name: "summary", label: "Summary", type: "i18n-textarea" },
      { name: "description", label: "Description", type: "i18n-textarea" },
      { name: "duration", label: "common.duration", type: "i18n" },
      { name: "audience", label: "common.audience", type: "i18n" },
      { name: "category", label: "common.category", type: "text" },
      { name: "cover_url", label: "Cover image", type: "image" },
      { name: "application_state", label: "common.status", type: "select", options: PROGRAM_APPLICATION_STATES, required: true },
      { name: "deadline", label: "common.deadline", type: "date" },
      { name: "sort_order", label: "Sort order", type: "number" },
      status,
      publishAt,
    ],
  },
  events: {
    key: "events",
    table: "events",
    title: "admin.menu.events",
    permission: "content.manage",
    titleField: "title",
    orderBy: { col: "starts_at", ascending: false },
    list: ["title", "event_type", "starts_at", "status"],
    fields: [
      { name: "title", label: "Title", type: "i18n", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "title", required: true },
      { name: "event_type", label: "common.category", type: "select", options: EVENT_TYPES, optionsPrefix: "eventTypes", required: true },
      { name: "summary", label: "Summary", type: "i18n-textarea" },
      { name: "description", label: "Description", type: "i18n-textarea" },
      { name: "starts_at", label: "Starts at", type: "datetime", required: true },
      { name: "ends_at", label: "Ends at", type: "datetime" },
      { name: "location", label: "common.location", type: "text" },
      { name: "cover_url", label: "Cover image", type: "image" },
      { name: "registration_open", label: "common.registration", type: "boolean" },
      { name: "capacity", label: "Capacity", type: "number" },
      status,
      publishAt,
    ],
  },
  competitions: {
    key: "competitions",
    table: "competitions",
    title: "admin.menu.competitions",
    permission: "content.manage",
    titleField: "title",
    orderBy: { col: "created_at", ascending: false },
    list: ["title", "registration_deadline", "status"],
    fields: [
      { name: "title", label: "Title", type: "i18n", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "title", required: true },
      { name: "summary", label: "Summary", type: "i18n-textarea" },
      { name: "description", label: "Description", type: "i18n-textarea" },
      { name: "prize", label: "pages.prize", type: "i18n" },
      { name: "registration_deadline", label: "pages.registrationDeadline", type: "date" },
      { name: "starts_at", label: "Starts at", type: "datetime" },
      { name: "ends_at", label: "Ends at", type: "datetime" },
      { name: "cover_url", label: "Cover image", type: "image" },
      status,
      publishAt,
    ],
  },
  news: {
    key: "news",
    table: "news",
    title: "admin.menu.news",
    permission: "content.manage",
    titleField: "title",
    orderBy: { col: "published_at", ascending: false },
    list: ["title", "category", "published_at", "status"],
    fields: [
      { name: "title", label: "Title", type: "i18n", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "title", required: true },
      { name: "excerpt", label: "Excerpt", type: "i18n-textarea" },
      { name: "body", label: "Body (blank line = new paragraph)", type: "i18n-textarea" },
      { name: "category", label: "common.category", type: "text" },
      { name: "cover_url", label: "Cover image", type: "image" },
      { name: "published_at", label: "common.date", type: "datetime" },
      status,
      publishAt,
    ],
  },
  partners: {
    key: "partners",
    table: "partners",
    title: "admin.menu.partners",
    permission: "content.manage",
    titleField: "name",
    orderBy: { col: "sort_order", ascending: true },
    list: ["name", "category", "status"],
    searchCols: ["name"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "name", required: true },
      { name: "category", label: "common.category", type: "select", options: PARTNER_CATEGORIES, optionsPrefix: "partnerCategories", required: true },
      { name: "logo_url", label: "Logo", type: "image" },
      { name: "website", label: "common.website", type: "url" },
      { name: "description", label: "Description", type: "i18n-textarea" },
      { name: "sort_order", label: "Sort order", type: "number" },
      status,
      publishAt,
    ],
  },
  mentors: {
    key: "mentors",
    table: "mentors",
    title: "admin.menu.mentors",
    permission: "mentorship.manage",
    titleField: "full_name",
    orderBy: { col: "full_name", ascending: true },
    list: ["full_name", "position", "organization", "status"],
    searchCols: ["full_name", "organization"],
    fields: [
      { name: "full_name", label: "forms.fullName", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "full_name", required: true },
      { name: "photo_url", label: "Photo", type: "image" },
      { name: "position", label: "common.position", type: "text" },
      { name: "organization", label: "common.organization", type: "text" },
      { name: "expertise", label: "common.expertise", type: "tags", help: "Comma separated" },
      { name: "experience", label: "common.experience", type: "i18n-textarea" },
      { name: "languages", label: "common.languages", type: "tags" },
      { name: "availability", label: "common.availability", type: "text" },
      { name: "bio", label: "Bio", type: "i18n-textarea" },
      { name: "email", label: "forms.email", type: "email", private: true },
      { name: "phone", label: "forms.phone", type: "text", private: true },
      status,
      publishAt,
    ],
  },
  investors: {
    key: "investors",
    table: "investors",
    title: "admin.menu.investors",
    permission: "content.manage",
    titleField: "name",
    orderBy: { col: "name", ascending: true },
    list: ["name", "investor_type", "status"],
    searchCols: ["name"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", slugFrom: "name", required: true },
      { name: "investor_type", label: "common.category", type: "select", options: ["venture", "angel", "bank", "fund", "grant", "corporate"] },
      { name: "logo_url", label: "Logo", type: "image" },
      { name: "description", label: "Description", type: "i18n-textarea" },
      { name: "industries", label: "pages.investorsInterests", type: "tags", help: INDUSTRIES.join(", ") },
      { name: "stages", label: "pages.investorsStages", type: "tags", help: PROJECT_STAGES.join(", ") },
      { name: "website", label: "common.website", type: "url" },
      { name: "contact_email", label: "forms.email", type: "email", private: true },
      status,
      publishAt,
    ],
  },
  pilots: {
    key: "pilots",
    table: "partner_projects",
    title: "admin.menu.pilots",
    permission: "projects.manage",
    titleField: "title",
    orderBy: { col: "created_at", ascending: false },
    list: ["title", "project_type", "status", "start_date"],
    searchCols: ["title"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "project_type", label: "common.category", type: "select", options: ["pilot", "challenge", "joint", "dual_education"], required: true },
      { name: "project_id", label: "admin.project", type: "project" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "status", label: "common.status", type: "select", options: ["proposed", "active", "completed", "cancelled"], required: true },
      { name: "start_date", label: "common.from", type: "date" },
      { name: "end_date", label: "common.to", type: "date" },
    ],
  },
  investments: {
    key: "investments",
    table: "funding_records",
    title: "admin.menu.investments",
    permission: "projects.manage",
    titleField: "source",
    orderBy: { col: "funded_on", ascending: false },
    list: ["source", "funding_type", "amount", "funded_on", "is_verified"],
    searchCols: ["source"],
    fields: [
      { name: "project_id", label: "admin.project", type: "project", required: true },
      { name: "source", label: "Source", type: "text", required: true },
      { name: "funding_type", label: "common.category", type: "select", options: ["grant", "investment", "loan", "prize", "other"], required: true },
      { name: "amount", label: "Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["UZS", "USD", "EUR"], required: true },
      { name: "funded_on", label: "common.date", type: "date", required: true },
      { name: "is_verified", label: "Verified", type: "boolean" },
      { name: "is_public", label: "Public", type: "boolean" },
      { name: "note", label: "common.comment", type: "textarea" },
    ],
  },
  commercialization: {
    key: "commercialization",
    table: "commercialization_records",
    title: "admin.menu.commercialization",
    permission: "projects.manage",
    titleField: "title",
    orderBy: { col: "recorded_on", ascending: false },
    list: ["title", "record_type", "recorded_on", "is_public"],
    searchCols: ["title"],
    fields: [
      { name: "project_id", label: "admin.project", type: "project", required: true },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "record_type", label: "common.category", type: "select", options: ["license", "patent", "sale", "spin_off", "implementation"], required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "recorded_on", label: "common.date", type: "date", required: true },
      { name: "revenue", label: "Revenue", type: "number" },
      { name: "is_public", label: "Public", type: "boolean" },
    ],
  },
  messages: {
    key: "messages",
    table: "contact_messages",
    title: "admin.menu.messages",
    permission: "content.manage",
    titleField: "subject",
    orderBy: { col: "created_at", ascending: false },
    list: ["name", "email", "subject", "status", "created_at"],
    searchCols: ["name", "email", "subject"],
    allowCreate: false,
    fields: [
      { name: "name", label: "forms.fullName", type: "text" },
      { name: "email", label: "forms.email", type: "email" },
      { name: "subject", label: "forms.subject", type: "text" },
      { name: "message", label: "forms.message", type: "textarea" },
      { name: "status", label: "common.status", type: "select", options: ["new", "read", "archived"], required: true },
    ],
  },
  subscribers: {
    key: "subscribers",
    table: "newsletter_subscribers",
    title: "footer.newsletterTitle",
    permission: "content.manage",
    titleField: "email",
    orderBy: { col: "created_at", ascending: false },
    list: ["email", "locale", "created_at"],
    searchCols: ["email"],
    readOnly: true,
    fields: [
      { name: "email", label: "forms.email", type: "email" },
      { name: "locale", label: "nav.language", type: "text" },
    ],
  },
  registrations: {
    key: "registrations",
    table: "event_registrations",
    title: "common.registration",
    permission: "content.manage",
    titleField: "full_name",
    orderBy: { col: "created_at", ascending: false },
    list: ["full_name", "email", "event_id", "created_at"],
    searchCols: ["full_name", "email"],
    readOnly: true,
    fields: [
      { name: "full_name", label: "forms.fullName", type: "text" },
      { name: "email", label: "forms.email", type: "email" },
      { name: "phone", label: "forms.phone", type: "text" },
    ],
  },
};

export function getResource(key: string): ResourceDef | null {
  return Object.prototype.hasOwnProperty.call(RESOURCES, key) ? RESOURCES[key] : null;
}
