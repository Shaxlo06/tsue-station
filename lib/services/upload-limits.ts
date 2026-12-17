import "server-only";
import { adminDb } from "@/lib/db";
import { maxUploadMb } from "@/lib/env";

/** Admin-configurable upload limit (site_settings.uploads.maxMb), never above the MAX_UPLOAD_MB env ceiling. */
export async function effectiveMaxUploadMb(): Promise<number> {
  const ceiling = maxUploadMb();
  try {
    const { data } = await adminDb().from("site_settings").select("value").eq("key", "uploads").maybeSingle();
    const v = Number((data as { value?: { maxMb?: number } } | null)?.value?.maxMb);
    return Number.isFinite(v) && v > 0 ? Math.min(v, ceiling) : ceiling;
  } catch {
    return ceiling;
  }
}
