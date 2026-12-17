import { NextResponse } from "next/server";
import { getAppMode, maxUploadMb } from "@/lib/env";
import { readDemoObject, verifyDemoStorageToken, writeDemoObject } from "@/lib/storage";

/** LOCAL DEMO ONLY: emulates Supabase signed upload/download URLs. Disabled otherwise. */
export async function PUT(request: Request) {
  if (getAppMode() !== "demo") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const target = verifyDemoStorageToken(new URL(request.url).searchParams.get("token") ?? "", "put");
  if (!target) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length || bytes.length > maxUploadMb() * 1024 * 1024) return NextResponse.json({ error: "file_size" }, { status: 413 });
  writeDemoObject(target.bucket, target.path, bytes);
  return NextResponse.json({ path: target.path });
}

export async function GET(request: Request) {
  if (getAppMode() !== "demo") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const target = verifyDemoStorageToken(new URL(request.url).searchParams.get("token") ?? "", "get");
  if (!target) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const bytes = readDemoObject(target.bucket, target.path);
  if (!bytes) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return new NextResponse(new Uint8Array(bytes), { headers: { "content-type": "application/octet-stream", "content-disposition": `attachment; filename="${target.path.split("/").pop()}"`, "cache-control": "private, no-store" } });
}
