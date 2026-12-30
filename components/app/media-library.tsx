"use client";

import Image from "next/image";
import { toast } from "sonner";
import { ActionButton } from "./action-button";
import { AdminForm } from "./admin-forms";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/form";
import { useI18n } from "@/components/providers/i18n-provider";
import { deleteMediaAction, uploadMediaAction } from "@/app/actions/admin";

export function MediaUpload() {
  const { t } = useI18n();
  return (
    <AdminForm action={uploadMediaAction} reset className="flex flex-wrap items-end gap-4">
      {({ pending, fe }) => (
        <>
          <Field label={t("admin.uploadImage")} htmlFor="m-file" hint={t("admin.uploadHint")} error={fe("file")}><input id="m-file" type="file" name="file" accept="image/jpeg,image/png,image/webp" required /></Field>
          <Button type="submit" disabled={pending}>{pending ? t("common.loading") : t("admin.upload")}</Button>
        </>
      )}
    </AdminForm>
  );
}

export function MediaItem({ path, url, info }: { path: string; url: string; info: string }) {
  const { t } = useI18n();
  return (
    <li className="rounded-2xl border border-line bg-white p-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-off-white"><Image src={url} alt="" fill sizes="280px" className="object-contain" unoptimized={url.startsWith("/api/")} /></div>
      <p className="mt-2 truncate text-xs text-muted" title={path}>{info}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success(t("admin.copied")), () => toast.error(t("validation.generic")))}>{t("admin.copyUrl")}</Button>
        <ActionButton action={deleteMediaAction.bind(null, path)} label={t("common.delete")} variant="danger" confirm={t("admin.confirmDeleteMedia")} />
      </div>
    </li>
  );
}
