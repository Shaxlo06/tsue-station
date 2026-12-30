"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import type { ActionResult } from "@/lib/actions";

type Variant = "primary" | "accent" | "outline" | "ghost" | "danger" | "link";

/** Runs a bound server action; optional inline confirmation (no browser dialogs). */
export function ActionButton({ action, label, variant = "outline", size = "sm", confirm, successMessage, redirectTo }: { action: () => Promise<ActionResult<unknown>>; label: string; variant?: Variant; size?: "sm" | "md" | "lg"; confirm?: string; successMessage?: string; redirectTo?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const res = await action();
      if (!res.ok) return void toast.error(t(res.error));
      toast.success(successMessage ?? (res.message ? t(res.message) : t("admin.saved")));
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
    });
  if (confirm) {
    return (
      <details className="relative inline-block">
        <summary className="list-none">
          <span className={`inline-flex cursor-pointer items-center rounded-full border px-4 py-2 text-sm ${variant === "danger" ? "border-danger/40 text-danger" : "border-line"}`}>{label}</span>
        </summary>
        <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-line bg-white p-4 shadow-lg">
          <p className="text-sm">{confirm}</p>
          <Button type="button" variant={variant === "danger" ? "danger" : "primary"} size="sm" className="mt-3 w-full" onClick={run} disabled={pending}>{pending ? t("common.loading") : t("common.yes")}</Button>
        </div>
      </details>
    );
  }
  return (
    <Button type="button" variant={variant} size={size} onClick={run} disabled={pending}>
      {pending ? t("common.loading") : label}
    </Button>
  );
}
