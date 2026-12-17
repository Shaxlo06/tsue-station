"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Browser client — used only to upload to server-issued signed upload URLs (no data access). */
export function createSupabaseBrowserClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
