import { PageTitle } from "@/components/app/app-shell";
import { BroadcastForm } from "@/components/app/admin-misc-forms";
import { ActionButton } from "@/components/app/action-button";
import { Badge, Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { adminDb } from "@/lib/db";
import { dispatchNowAction } from "@/app/actions/admin";
import { getT } from "@/lib/i18n/messages";
import { formatDateTime } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

type Outbox = { id: string; channel: string; status: string; attempts: number; last_error: string | null; created_at: string; next_attempt_at: string | null };

export default async function AdminNotifications({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePagePermission(locale, "notifications.send");
  const { data } = await adminDb().from("notification_outbox").select("id,channel,status,attempts,last_error,created_at,next_attempt_at").order("created_at", { ascending: false }).limit(50);
  const outbox = (data ?? []) as Outbox[];
  return (
    <>
      <PageTitle title={t("admin.menu.notifications")} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card className="p-6"><h2 className="mb-4 text-lg font-semibold">{t("admin.sendNotification")}</h2><BroadcastForm /></Card>
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{t("admin.outbox")}</h2>{can(session.roles, "integrations.manage") ? <ActionButton action={dispatchNowAction} label={t("admin.dispatchNow")} /> : null}</div>
          <p className="mb-3 text-xs text-muted">{t("admin.outboxNote")}</p>
          <ul className="divide-y divide-line text-sm">
            {outbox.map((o) => <li key={o.id} className="flex items-center justify-between py-2"><span>{o.channel} · {formatDateTime(o.created_at, locale)}{o.last_error ? <span className="block text-xs text-danger">{o.last_error}</span> : null}</span><Badge tone={o.status === "sent" ? "green" : o.status === "failed" ? "red" : "neutral"}>{o.status} · {o.attempts}</Badge></li>)}
            {!outbox.length ? <li className="py-6 text-center text-muted">—</li> : null}
          </ul>
        </Card>
      </div>
    </>
  );
}
