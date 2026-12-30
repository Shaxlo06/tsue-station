# Deployment

Status: **live** on https://tsue-station.vercel.app (Vercel project `tsue-station`, production branch `main`).
The sections below describe the configuration; the steps are only needed again for a new environment.

## Release procedure

1. `npm run check`.
2. If `supabase/migrations` changed, apply the new files first (`supabase db push`, or paste the file into the SQL
   Editor). Migrations are additive, so the previous version of the site keeps working.
3. Push to `main`; Vercel builds and deploys. Verify the live site.

**Rollback:** Vercel → Deployments → previous deployment → *Instant Rollback* (or `vercel rollback`), then
`git revert` the commit and push. Leave the database as it is: earlier code ignores the added columns and tables.

## 1. Supabase

1. Create a project (region close to Uzbekistan, e.g. Frankfurt `eu-central-1`).
2. Apply the schema: `supabase link --project-ref <ref>` then `supabase db push`.
3. Load reference data: run `supabase/seed.sql` in the SQL editor (roles, categories, researcher subtypes,
   industries, the 100-point criteria, the 10 proposed programs as **drafts**, empty site settings).
4. Auth → URL configuration: Site URL `https://tsue-station.uz`; redirect URLs
   `https://tsue-station.uz/api/auth/callback`, `https://*.vercel.app/api/auth/callback` (previews) and
   `http://localhost:3000/api/auth/callback`.
5. Auth → Email: enable email confirmations; configure a custom SMTP sender for production volume.
6. Storage: buckets are created by `20261217000004_storage.sql` (`application-documents` private,
   `public-media` public).
7. Sign up on the site with the administrator's real email, then grant Super Admin (see DATABASE.md).

## 2. Vercel

1. Import the GitHub repository (framework: Next.js; build command `npm run build`; Node 24).
2. Environment variables (Production and Preview):

| Variable | Value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key | public; RLS protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | service role / secret key | **Sensitive**, server only |
| `NEXT_PUBLIC_SITE_URL` | `https://tsue-station.uz` | canonical URLs, sitemap, auth redirects |
| `MAX_UPLOAD_MB` | `20` | ceiling; admins can lower it in Settings |
| `CRON_SECRET` | random ≥ 16 chars | protects `/api/notifications/dispatch` |
| `TELEGRAM_INTEGRATION_ENABLED` | `false` | Phase 2 |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_INTEGRATION_API_KEY` | empty | Phase 2 |

   Do **not** set `ALLOW_DEMO_MODE` or `DEMO_SESSION_SECRET` in Vercel. Without Supabase variables a
   production deployment runs in *unconfigured* mode (empty public pages, sign-in disabled).
3. Domain: add `tsue-station.uz` and `www.tsue-station.uz` (redirect www → apex). Copy the DNS
   records that Vercel shows for the project into the registrar's panel; do not reuse values from old documentation.
4. Optional cron (needed only once Telegram delivery exists) — add `vercel.json`:
   ```json
   { "crons": [{ "path": "/api/notifications/dispatch", "schedule": "*/10 * * * *" }] }
   ```
   (Sub-daily schedules require a paid Vercel plan.)
5. Firewall: add WAF rate-limit rules for `POST` requests to `/login`, `/register`, `/forgot-password`,
   `/contact` and `/api/integrations/*`; the in-app limiter is per instance only.

### Switching to tsue-station.uz

`NEXT_PUBLIC_SITE_URL` is set to `https://tsue-station.vercel.app` until the domain resolves, because confirmation and
password-reset e-mails link to it. Once https://tsue-station.uz opens: change the variable to `https://tsue-station.uz`,
redeploy, and set the Supabase Site URL and redirect URLs from section 1.

## 3. After the first deploy

- Admin → Settings: enter **official** contact details and social links (only verified ones).
- Admin → Inkubatsiya dasturlari: review the proposed programs and publish the approved ones.
- Admin → Sayt kontenti: optionally override the hero text.
- Add real partners, mentors and investors only with their consent.
- Verify `https://tsue-station.uz/sitemap.xml` and `robots.txt`; submit the sitemap to search engines.

## Local verification before deploying

```bash
npm run check        # lint + typecheck + tests (incl. SQL migrations on PGlite) + production build
```
