# Architecture

## Overview

TSUE STATION is a single Next.js App Router application. Pages are React Server Components; interactive
pieces (forms, wizard, charts, menus) are client components. All mutations go through **server actions**
(`app/actions/*`) or **route handlers** (`app/api/*`), which call the service layer in `lib/services/*`.

```
Browser ──► proxy.ts (locale routing, session refresh, /dashboard & /admin gate)
        ──► Server Components ──► lib/services/* ──► lib/db (Supabase | demo MemoryDb)
        ──► Server Actions    ──► requireUser / requirePermission ──► lib/services/*
Future Telegram bot ──► /api/integrations/telegram/* ──► the same lib/services/*
```

## Modes (`lib/env.ts`)

| Mode | When | Data |
| --- | --- | --- |
| `supabase` | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` set | Supabase Postgres/Auth/Storage |
| `demo` | no Supabase env and not production | `.demo-data/db.json`, labelled demo records, HMAC-signed demo session cookie |
| `unconfigured` | production without Supabase env | read-only empty store; auth disabled |

`lib/db/memory.ts` implements the subset of the supabase-js query builder the app uses (filters, ordering,
ranges, column projection, unique constraints with `23505` errors, RPC registry). `lib/db/demo-rpc.ts` mirrors
the SQL workflow functions so demo behaviour matches production.

## Authorization

1. **Server-side checks first.** Every server action and route handler calls `requireUser()` /
   `requirePermission()` (`lib/auth/session.ts`). Roles are read from `user_roles` on every request — never
   from the client or JWT claims.
2. **Permissions** are derived from roles in `lib/auth/permissions.ts` (single source of truth). Only a
   Super Admin can grant privileged roles; users can never assign roles to themselves.
3. **Ownership checks** live in the services (e.g. `getOwnApplication` filters by `applicant_id`).
4. **Row Level Security** (see DATABASE.md) protects every direct database path that uses the anon key.
   The server uses the service role only after steps 1–3.
5. Hidden buttons are never a security mechanism: pages re-check permissions and redirect.

## Key flows

- **Application**: 6-step wizard (`components/forms/application-wizard.tsx`), category chosen first,
  category-specific fields, Zod schemas shared by client and server (`lib/validations/application.ts`),
  draft saved on every step, reference number `TS-YYYY-XXXXXX`, submission through
  `change_application_status` (atomic: status + history + notification + outbox).
- **Uploads**: the server validates type/extension/size and ownership, issues a signed upload URL for the
  private bucket, the browser uploads directly, then the server stats the object and registers it. Downloads
  go through `/api/documents/[id]` (authorization + audit log, then a 60-second signed URL).
- **Review**: staff transitions are whitelisted (`STAFF_TRANSITIONS`); revision requests require a comment;
  approval creates an **unpublished** project owned by the applicant. Publication is a separate explicit action
  with a whitelist of public fields — confidential application data is never copied automatically.
- **Evaluation**: configurable criteria (default 100 points), scores normalised to 0–100, conflict of interest
  hides materials, submitted evaluations are immutable (DB trigger), applicant sees only feedback that staff
  marked visible, without expert identity.
- **Investors**: see public fields only; requests go to staff, who forward them to the applicant for consent.
  No financial transactions are processed.
- **Notifications**: typed rows (`type` + `data`) rendered through i18n at read time; an outbox row is created
  only for users with a verified Telegram link; the dispatcher (`/api/notifications/dispatch`, cron) leaves
  rows pending while Telegram is disabled.

## Internationalisation

Uzbek is the default locale and unprefixed (`/startups`), English and Russian are `/en/...` and `/ru/...`.
`proxy.ts` rewrites unprefixed paths to `/uz/...`, redirects `/uz/...` to the unprefixed URL and honours the
`NEXT_LOCALE` cookie. All UI text lives in `messages/{uz,en,ru,zh-Hans,kk,ky,tg,kaa}.json`; CMS content is stored as
`per-locale` JSON and falls back to Uzbek. `npm run i18n:check` and the Vitest parity test keep the eight
files in sync.

## Rendering & SEO

Pages are rendered per request (`dynamic = "force-dynamic"` on the locale layout) because the header and
dashboards depend on the session and scheduled content must appear on time. Per-page metadata, canonical
URLs and `hreflang` alternates come from `pageMeta()`; `sitemap.xml` lists published content in all
locales; `robots.txt` excludes dashboards, admin and API routes. Unknown URLs return a real 404.

## Security headers

`next.config.ts` sets HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
`X-Frame-Options: DENY` and a restrictive Content-Security-Policy. Secrets are read only in server modules
(`import "server-only"`); nothing secret is prefixed with `NEXT_PUBLIC_`.

## Rate limiting

`lib/security/rate-limit.ts` is an in-memory limiter (per server instance) for login, registration,
password reset, contact, newsletter, event registration and integration endpoints. On Vercel add WAF
rate-limit rules for `/login`, `/register` and `/api/integrations/*` for a global limit.
