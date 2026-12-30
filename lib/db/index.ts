import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAppMode } from "@/lib/env";
import { MemoryDb, type Tables } from "./memory";
import { demoRpcs } from "./demo-rpc";
import { createSupabaseAdminClient, createSupabaseAnonClient } from "@/lib/supabase/server";

export type Db = SupabaseClient;

/** Unique constraints mirrored for the demo store (keep in sync with the SQL schema). */
export const UNIQUE_KEYS: Record<string, string[][]> = {
  applications: [["reference_no"], ["submission_source", "external_submission_id"]],
  projects: [["slug"], ["application_id"]],
  programs: [["slug"]],
  events: [["slug"]],
  news: [["slug"]],
  competitions: [["slug"]],
  competition_applications: [["reference_no"], ["competition_id", "profile_id"]],
  competition_scores: [["application_id", "criterion_id", "jury_id"]],
  industries: [["code"]],
  partners: [["slug"]],
  ecosystem_organizations: [["slug"]],
  mentors: [["slug"], ["profile_id"]],
  investors: [["slug"]],
  user_roles: [["profile_id", "role_code"]],
  evaluations: [["application_id", "expert_id"]],
  evaluation_scores: [["evaluation_id", "criterion_id"]],
  evaluation_criteria: [["code"]],
  mentor_assignments: [["mentor_id", "project_id"]],
  newsletter_subscribers: [["email"]],
  event_registrations: [["event_id", "email"]],
  external_accounts: [["provider", "provider_user_id"], ["provider", "profile_id"]],
  integration_events: [["provider", "idempotency_key"]],
  site_settings: [["key"]],
  content_sections: [["key"]],
  demo_auth_users: [["email"]],
  experts: [["profile_id"]],
  application_documents: [["storage_path"]],
};

const globalStore = globalThis as unknown as { __tsDemoTables?: Tables; __tsDemoDir?: string };

export function demoDataDir() {
  return globalStore.__tsDemoDir ?? process.env.DEMO_DATA_DIR ?? path.join(process.cwd(), ".demo-data");
}

/** Tests can point the demo store at an isolated directory / in-memory tables. */
export function __setDemoTables(tables: Tables | undefined, dir?: string) {
  globalStore.__tsDemoTables = tables;
  if (dir) globalStore.__tsDemoDir = dir;
}

function loadDemo(): Tables {
  if (globalStore.__tsDemoTables) return globalStore.__tsDemoTables;
  const file = path.join(demoDataDir(), "db.json");
  if (fs.existsSync(file)) {
    globalStore.__tsDemoTables = JSON.parse(fs.readFileSync(file, "utf8")) as Tables;
  } else {
    // Lazy import keeps the seed (with hashed demo passwords) out of production paths.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { buildDemoSeed } = require("./demo-seed") as typeof import("./demo-seed");
    globalStore.__tsDemoTables = buildDemoSeed();
    saveDemo(globalStore.__tsDemoTables);
  }
  return globalStore.__tsDemoTables;
}

function saveDemo(tables: Tables) {
  if (process.env.DEMO_PERSIST === "false") return;
  const dir = demoDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "db.json");
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(tables));
  fs.renameSync(`${file}.tmp`, file);
}

let demoDb: MemoryDb | null = null;
let emptyDb: MemoryDb | null = null;

export function getDemoDb(): MemoryDb {
  demoDb ??= new MemoryDb({ load: loadDemo, save: saveDemo, unique: UNIQUE_KEYS, rpcs: demoRpcs });
  return demoDb;
}

function getEmptyDb(): MemoryDb {
  const tables: Tables = {};
  emptyDb ??= new MemoryDb({ load: () => tables, save: () => undefined, readOnly: true });
  return emptyDb;
}

/**
 * Privileged server-side client. Call ONLY after server-side authorization
 * (requireSession / requirePermission / ownership checks in lib/services).
 */
export function adminDb(): Db {
  const mode = getAppMode();
  if (mode === "supabase") return createSupabaseAdminClient();
  if (mode === "demo") return getDemoDb() as unknown as Db;
  return getEmptyDb() as unknown as Db;
}

/** Anonymous client for public content — Row Level Security enforces "published only". */
export function publicDb(): Db {
  const mode = getAppMode();
  if (mode === "supabase") return createSupabaseAnonClient();
  if (mode === "demo") return getDemoDb() as unknown as Db;
  return getEmptyDb() as unknown as Db;
}

export class DbOperationError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

/** Unwrap a supabase-style result or throw (error details are logged server-side, never sent to clients). */
export function must<T>(result: { data: unknown; error: { message: string; code?: string } | null }, context: string): T {
  if (result.error) {
    console.error(`[db] ${context}: ${result.error.code ?? ""} ${result.error.message}`);
    throw new DbOperationError(result.error.message, result.error.code);
  }
  return result.data as T;
}
