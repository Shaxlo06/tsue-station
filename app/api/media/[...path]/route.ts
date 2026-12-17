import { NextResponse } from "next/server";
import { getAppMode } from "@/lib/env";
import { PUBLIC_BUCKET, readDemoObject } from "@/lib/storage";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** LOCAL DEMO ONLY: serves public CMS images (production uses the Supabase public bucket URL). */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (getAppMode() !== "demo") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const { path } = await params;
  const objectPath = path.join("/");
  const ext = objectPath.split(".").pop()?.toLowerCase() ?? "";
  if (!TYPES[ext] || objectPath.includes("..")) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const bytes = readDemoObject(PUBLIC_BUCKET, objectPath);
  if (!bytes) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(bytes), { headers: { "content-type": TYPES[ext], "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } });
}
