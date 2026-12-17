"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { setActiveAction, setRoleAction } from "@/app/actions/admin";
import { cn } from "@/lib/utils";

export function UserRoles({ userId, roles, assignable, active, self }: { userId: string; roles: string[]; assignable: string[]; active: boolean; self: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const toggle = (role: string, grant: boolean) =>
    start(async () => {
      const r = await setRoleAction(userId, role, grant);
      if (!r.ok) return void toast.error(t(r.error));
      toast.success(t("admin.saved"));
      router.refresh();
    });
  return (
    <div className="flex flex-wrap items-center gap-1">
      {[...new Set([...roles, ...assignable])].map((role) => {
        const has = roles.includes(role);
        const can = assignable.includes(role);
        return (
          <button
            key={role}
            type="button"
            disabled={!can || pending}
            aria-pressed={has}
            onClick={() => toggle(role, !has)}
            className={cn("rounded-full border px-2.5 py-0.5 text-xs transition-colors", has ? "border-brand bg-brand text-white" : "border-line text-muted hover:border-ink/40", !can && "cursor-not-allowed opacity-60")}
            title={can ? (has ? t("admin.removeRole") : t("admin.assignRole")) : undefined}
          >
            {t(`roles.${role}`)}
          </button>
        );
      })}
      {!self && assignable.length ? (
        <button type="button" disabled={pending} onClick={() => start(async () => { const r = await setActiveAction(userId, !active); if (!r.ok) toast.error(t(r.error)); else router.refresh(); })} className="ml-2 text-xs text-danger underline">
          {active ? t("admin.deactivate") : t("admin.activate")}
        </button>
      ) : null}
    </div>
  );
}
