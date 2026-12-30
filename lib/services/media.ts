import "server-only";
import { randomUUID } from "node:crypto";
import { can } from "@/lib/auth/permissions";
import { listPublicMedia, PUBLIC_BUCKET, removeObject, uploadPublicImage } from "@/lib/storage";
import type { SessionUser } from "@/lib/types";
import { audit } from "./audit";
import { MAX_IMAGE, sniffImage } from "./cms";
import { ServiceError } from "./errors";

function assertContent(actor: SessionUser) {
  if (!can(actor.roles, "content.manage")) throw new ServiceError("validation.forbidden", 403);
}

export const MEDIA_PAGE = 24;

export async function listMedia(actor: SessionUser, page: number) {
  assertContent(actor);
  const items = await listPublicMedia(MEDIA_PAGE + 1, (page - 1) * MEDIA_PAGE);
  return { items: items.slice(0, MEDIA_PAGE), hasMore: items.length > MEDIA_PAGE };
}

export async function uploadMedia(actor: SessionUser, file: File) {
  assertContent(actor);
  if (file.size > MAX_IMAGE) throw new ServiceError("validation.checkFields", 400, { file: "validation.imageSize" });
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) throw new ServiceError("validation.checkFields", 400, { file: "validation.fileType" });
  const path = `cms/${randomUUID()}.${kind.ext}`;
  await uploadPublicImage(path, bytes, kind.type);
  await audit(actor.id, "media.uploaded", "storage", path);
}

export async function deleteMedia(actor: SessionUser, path: string) {
  assertContent(actor);
  if (!/^cms\/[\w-]+\.(png|jpg|webp)$/.test(path)) throw new ServiceError("validation.invalid");
  await removeObject(PUBLIC_BUCKET, path);
  await audit(actor.id, "media.deleted", "storage", path);
}
