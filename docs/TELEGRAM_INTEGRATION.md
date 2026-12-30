# Telegram integration — Phase 2 preparation

Phase 1 ships **without** a Telegram bot. The platform builds and runs with every Telegram variable empty.
This document describes what is already prepared and what Phase 2 has to add.

## Current state (Phase 1)

| Item | State |
| --- | --- |
| `TELEGRAM_INTEGRATION_ENABLED` | `false` — every integration endpoint returns `503 {"error":"integration_not_configured"}` |
| Bot token | not used anywhere in Phase 1, never sent to the browser |
| Application service | `createApplicationFromIntegration()` (`lib/services/applications.ts`) — same validation and workflow as the web form, idempotent by `external_submission_id` |
| Account linking | one-time 8-digit code generated in **Dashboard → Profile** (only when enabled), stored hashed, valid 10 minutes |
| Notifications | `notification_outbox` rows are created only for users with a **verified** Telegram link; the dispatcher keeps them `pending` while the integration is disabled |
| Audit | inbound requests recorded in `integration_events` (payload hash only, never document contents) |
| Admin | **Admin → Integrations** shows whether variables are set (never their values), linked-account count and recent events |

Database fields already present: `applications.submission_source` (`web` / `telegram` / `admin`),
`external_submission_id`, `external_account_id`, `integration_status`; tables `external_accounts`,
`account_link_codes`, `integration_settings`, `integration_events`, `notification_outbox`.

## Security model

- Two secrets, both ≥ 32 characters, compared in constant time:
  - `TELEGRAM_WEBHOOK_SECRET` — Telegram sends it in `X-Telegram-Bot-Api-Secret-Token` (set via `setWebhook`).
  - `TELEGRAM_INTEGRATION_API_KEY` — the bot service sends `Authorization: Bearer <key>` for server-to-server calls.
- A shorter or missing secret is treated as *not configured* (503), never as open access.
- A Telegram user can act only after linking a verified platform account; the Telegram username is never
  used as identity proof.
- Applications created through Telegram belong to the linked profile; staff see `submission_source = telegram`
  and can filter by source.
- Per-endpoint in-memory rate limit (120/min per instance) + recommended Vercel WAF rule for `/api/integrations/*`.

## Endpoints

All live under `/api/integrations/telegram/` and require `TELEGRAM_INTEGRATION_ENABLED=true` plus the secret.

| Method & path | Auth | Body / query | Responses |
| --- | --- | --- | --- |
| `POST /webhook` | webhook secret header | Telegram `Update` | `200 {ok, handled:false}`; duplicates by `update_id` → `{ok, duplicate:true}` |
| `POST /account-link` | API key | `{code, telegram_user_id, telegram_chat_id, telegram_username?}` | `200 {linked:true}` / `400 invalid_or_expired_code` |
| `POST /applications` | API key | `{external_submission_id, telegram_user_id, application:{…same fields as the web form…}}` | `201 {id, reference_no, status, duplicate:false}` / `200 … duplicate:true` / `403 account_not_linked` / `422 validation_failed` |
| `GET /applications/{id}/status?telegram_user_id=` | API key | — | `200 {id, reference_no, status, updated_at}` / `404` for other users' applications |
| `POST /documents` | API key | — | `501 not_implemented` (planned) |

## Phase 2 steps

1. Create the bot with @BotFather; store the token as `TELEGRAM_BOT_TOKEN` (Vercel → Environment Variables,
   *Sensitive*, Production only).
2. Generate two random secrets (`openssl rand -hex 32`) for `TELEGRAM_WEBHOOK_SECRET` and
   `TELEGRAM_INTEGRATION_API_KEY`.
3. Decide the architecture:
   - **Bot inside this app**: implement update handling in `app/api/integrations/telegram/webhook/route.ts`
     (conversation state in a new table), calling `createApplicationFromIntegration()` directly; or
   - **Separate bot service**: the service keeps conversation state and calls the endpoints above with the API key.
4. Register the webhook:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://tsue-station.vercel.app/api/integrations/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>`
5. Implement sending in `lib/services/dispatch.ts` (`sendMessage` to `provider_chat_id`, Uzbek/English/Russian
   text from `messages/*.json`), keep retries/backoff, never log message bodies with personal data.
6. Implement document upload: download the Telegram file server-side, validate type/size exactly like
   `validateFileMeta`, store in the private `application-documents` bucket, register via the documents service.
7. Schedule the dispatcher (Vercel Cron → `GET /api/notifications/dispatch`; Vercel sends `Authorization: Bearer <CRON_SECRET>` automatically when `CRON_SECRET` is set).
8. Set `TELEGRAM_INTEGRATION_ENABLED=true`, redeploy, link a test account from **Dashboard → Profile** and run
   an end-to-end submission.
