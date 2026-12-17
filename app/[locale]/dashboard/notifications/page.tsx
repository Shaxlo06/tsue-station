import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { ActionButton } from "@/components/app/action-button";
import { Card, EmptyState } from "@/components/ui/misc";
import { requirePageSession } from "@/lib/auth/session";
import { listNotifications, renderNotification } from "@/lib/services/notifications";
import { markAllReadAction } from "@/app/actions/dashboard";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDateTime, cn } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

export default async function NotificationsPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale);
  const items = await listNotifications(session.id, 100);
  return (
    <>
      <PageTitle title={t("dashboard.notifications")} actions={items.some((n) => !n.read_at) ? <ActionButton action={markAllReadAction} label={t("common.markAllRead")} /> : null} />
      {items.length ? (
        <Card className="divide-y divide-line">
          {items.map((n) => {
            const r = renderNotification(n, t);
            const body = (
              <div className={cn("flex gap-4 p-5", !n.read_at && "bg-soft-green/40")}>
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read_at ? "bg-line" : "bg-brand")} aria-hidden />
                <div className="min-w-0">
                  <p className={cn("text-sm", !n.read_at && "font-semibold")}>{r.title}{!n.read_at ? <span className="sr-only"> ({t("common.unread")})</span> : null}</p>
                  {r.body ? <p className="mt-1 text-sm text-muted">{r.body}</p> : null}
                  <p className="mt-1 text-xs text-muted">{formatDateTime(n.created_at, locale)}</p>
                </div>
              </div>
            );
            return n.link && n.link.startsWith("/") ? <Link key={n.id} href={localePath(locale, n.link)} className="block hover:bg-off-white">{body}</Link> : <div key={n.id}>{body}</div>;
          })}
        </Card>
      ) : <EmptyState title={t("dashboard.noNotifications")} />}
    </>
  );
}
