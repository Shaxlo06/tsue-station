import "server-only";

export type AppMode = "supabase" | "demo" | "unconfigured";

export function hasSupabaseEnv() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * supabase     — production data layer (Supabase Postgres + Auth + Storage)
 * demo         — LOCAL development only: JSON file store in .demo-data/ with labelled demo records
 * unconfigured — production build without credentials: read-only, empty data, auth disabled
 */
export function getAppMode(): AppMode {
  if (hasSupabaseEnv()) return "supabase";
  const production = process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
  if (production && process.env.ALLOW_DEMO_MODE !== "local-preview-only") return "unconfigured";
  return "demo";
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://tsuestation.com").replace(/\/$/, "");
}

export function maxUploadMb() {
  const n = Number(process.env.MAX_UPLOAD_MB);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 20;
}

export function isTelegramEnabled() {
  return process.env.TELEGRAM_INTEGRATION_ENABLED === "true";
}
