const [requestedWebhookUrl] = process.argv.slice(2);
// Fixed on purpose: VERCEL_PROJECT_PRODUCTION_URL switches to the custom domain as soon as it is added to the
// project, before its DNS resolves, and Telegram rejects a webhook host it cannot resolve.
const productionHost = process.env.TELEGRAM_WEBHOOK_HOST || "tsue-station.vercel.app";
const webhookUrl =
  requestedWebhookUrl ??
  (process.env.VERCEL_ENV === "production" && productionHost
    ? `https://${productionHost}/api/telegram/webhook`
    : undefined);

if (!webhookUrl) {
  console.log("Telegram webhook setup skipped outside Vercel Production.");
  process.exit(0);
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

if (!token || !secret) {
  throw new Error("TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET are required");
}

const apiUrl = `https://api.telegram.org/bot${token}`;

/** Telegram keeps the previously registered webhook, so an outage on its side must not block a website release. */
async function request(url, init) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
    } catch (error) {
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
        continue;
      }
      console.warn(`Telegram API is unreachable (${error?.cause?.code ?? error?.name}). Webhook left unchanged.`);
      process.exit(0);
    }
  }
}

async function telegram(method, body) {
  const response = await request(`${apiUrl}/${method}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(`${method} failed: ${result.description ?? response.statusText}`);
  }

  return result.result;
}

const bot = await telegram("getMe");
await telegram("setWebhook", {
  url: webhookUrl,
  secret_token: secret,
  allowed_updates: ["message", "callback_query"],
  drop_pending_updates: false,
});
const info = await telegram("getWebhookInfo");

console.log(
  JSON.stringify(
    {
      botUsername: bot.username,
      botUrl: `https://t.me/${bot.username}`,
      webhookUrl: info.url,
      pendingUpdateCount: info.pending_update_count,
      lastErrorDate: info.last_error_date ?? null,
      lastErrorMessage: info.last_error_message ?? null,
      allowedUpdates: info.allowed_updates ?? [],
    },
    null,
    2,
  ),
);
