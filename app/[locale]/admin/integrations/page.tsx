import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card } from "@/components/ui/misc";
import { requirePagePermission } from "@/lib/auth/session";
import { adminDb } from "@/lib/db";
import { isTelegramEnabled } from "@/lib/env";
import { getT } from "@/lib/i18n/messages";
import { formatDateTime } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";

type Ev = { id: string; direction: string; event_type: string; status: string; error: string | null; created_at: string };

export default async function AdminIntegrations({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "integrations.manage");
  const db = adminDb();
  const [{ data: events }, { count: linked }] = await Promise.all([
    db.from("integration_events").select("id,direction,event_type,status,error,created_at").eq("provider", "telegram").order("created_at", { ascending: false }).limit(50),
    db.from("external_accounts").select("id", { count: "exact", head: true }).eq("provider", "telegram").not("verified_at", "is", null),
  ]);
  const enabled = isTelegramEnabled();
  // Only presence flags are shown — secret values never leave the server.
  const checks: [string, boolean][] = [
    ["TELEGRAM_INTEGRATION_ENABLED", enabled],
    ["TELEGRAM_BOT_TOKEN", Boolean(process.env.TELEGRAM_BOT_TOKEN)],
    ["TELEGRAM_WEBHOOK_SECRET", (process.env.TELEGRAM_WEBHOOK_SECRET ?? "").length >= 32],
    ["TELEGRAM_INTEGRATION_API_KEY", (process.env.TELEGRAM_INTEGRATION_API_KEY ?? "").length >= 32],
  ];
  return (
    <>
      <PageTitle title={t("admin.menu.integrations")} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{t("admin.integrationTelegram")}</h2><Badge tone={enabled ? "green" : "neutral"}>{enabled ? t("admin.integrationEnabled") : t("admin.integrationDisabled")}</Badge></div>
          <p className="mb-4 text-sm text-muted">{t("admin.telegramPhase2")}</p>
          <ul className="space-y-2 text-sm">{checks.map(([k, ok]) => <li key={k} className="flex items-center justify-between gap-2"><code className="text-xs">{k}</code><Badge tone={ok ? "green" : "neutral"}>{ok ? t("admin.configured") : t("admin.notSet")}</Badge></li>)}</ul>
          <p className="mt-4 text-sm">{t("admin.linkedAccounts")}: <strong>{linked ?? 0}</strong></p>
          <p className="mt-4 text-xs text-muted">docs/TELEGRAM_INTEGRATION.md</p>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("admin.events")}</h2>
          <ul className="divide-y divide-line text-sm">
            {((events ?? []) as Ev[]).map((e) => <li key={e.id} className="flex items-center justify-between gap-2 py-2"><span>{e.direction} · {e.event_type}<span className="block text-xs text-muted">{formatDateTime(e.created_at, locale)}{e.error ? ` · ${e.error}` : ""}</span></span><Badge tone={e.status === "processed" ? "green" : e.status === "rejected" || e.status === "failed" ? "red" : "neutral"}>{e.status}</Badge></li>)}
            {!events?.length ? <li className="py-6 text-center text-muted">—</li> : null}
          </ul>
        </Card>
      </div>
    </>
  );
}
