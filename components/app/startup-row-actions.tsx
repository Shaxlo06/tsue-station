"use client";

import { ArrowDown, ArrowUp, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import { moveStartupAction, startupFlagAction } from "@/app/actions/admin";
import type { ActionResult } from "@/lib/actions";
import { cn } from "@/lib/utils";

export function StartupRowActions({ id, published, featured, archived }: { id: string; published: boolean; featured: boolean; archived: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    start(async () => {
      const res = await action();
      if (!res.ok) return void toast.error(t(res.error));
      toast.success(t("admin.saved"));
      router.refresh();
    });
  const icon = "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line hover:border-ink disabled:opacity-40";
  return (
    <>
      <button type="button" className={icon} disabled={pending} onClick={() => run(() => moveStartupAction(id, -1))} aria-label={t("admin.startup.moveUp")} title={t("admin.startup.moveUp")}><ArrowUp className="h-4 w-4" aria-hidden /></button>
      <button type="button" className={icon} disabled={pending} onClick={() => run(() => moveStartupAction(id, 1))} aria-label={t("admin.startup.moveDown")} title={t("admin.startup.moveDown")}><ArrowDown className="h-4 w-4" aria-hidden /></button>
      {published ? (
        <button type="button" className={icon} disabled={pending} aria-pressed={featured} onClick={() => run(() => startupFlagAction(id, featured ? "unfeature" : "feature"))} aria-label={t("admin.isFeatured")} title={t("admin.isFeatured")}><Star className={cn("h-4 w-4", featured && "fill-brand text-brand")} aria-hidden /></button>
      ) : null}
      <Button type="button" size="sm" variant={published ? "outline" : "primary"} disabled={pending} onClick={() => run(() => startupFlagAction(id, published ? "unpublish" : "publish"))}>{published ? t("common.unpublish") : t("common.publish")}</Button>
      {!archived ? <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => run(() => startupFlagAction(id, "archive"))}>{t("admin.startup.archive")}</Button> : null}
    </>
  );
}
