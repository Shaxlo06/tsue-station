# TSUE STATION

University startup, incubation, research-commercialization and industry-collaboration platform of the
Incubation Center of Tashkent State University of Economics (TSUE / TDIU).

> **G‘oyadan global biznesgacha.** — *From idea to global impact.*

Production domain: https://tsue-station.uz (fallback https://tsue-station.vercel.app — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).

## Stack

Next.js 16 (App Router, Turbopack, `proxy.ts`) · React 19 · TypeScript (strict) · Tailwind CSS 4 · motion ·
lucide-react · React Hook Form + Zod · Recharts · ExcelJS · Supabase (Postgres, Auth, Storage) · Vitest + PGlite.

## Quick start (local demo mode)

```bash
npm install
cp .env.example .env.local      # leave the Supabase values empty for demo mode
npm run dev                     # http://localhost:3000
```

With no Supabase credentials and `NODE_ENV !== "production"` the app runs in **demo mode**: data lives in
`.demo-data/db.json` (git-ignored) and is seeded with records that are clearly labelled **“Namuna / Demo”**.
Demo accounts (password `Demo12345`) are listed on the login page:

| Email | Role |
| --- | --- |
| superadmin@demo.local | Super Admin |
| admin@demo.local | Administrator |
| manager@demo.local | Incubation Manager |
| expert@demo.local | Expert |
| mentor@demo.local | Mentor |
| investor@demo.local | Investor |
| partner@demo.local | Partner Representative |
| applicant@demo.local | Applicant |

`npm run demo:reset` deletes the demo store (it is re-seeded on the next request).

A production build **without** Supabase credentials runs in **unconfigured** mode: public pages render with
empty states, sign-in is disabled and no demo data is shown.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsconfig.typecheck.json`, independent of generated `.next` types) |
| `npm test` | Vitest: unit tests + SQL migration tests on embedded Postgres (PGlite) |
| `npm run i18n:check` | Finds translation keys used in code but missing in `messages/*.json`, and drift between the eight languages |
| `npm run check` | lint + typecheck + test + build |

## Structure

```
app/[locale]/(public)     public site (uz unprefixed, /en, /ru)
app/[locale]/(auth)       login, register, password reset
app/[locale]/dashboard    applicant / expert / mentor / investor / partner workspace
app/[locale]/admin        administration panel (23 sections)
app/actions               server actions (all authorization happens server-side)
app/api                   route handlers (documents, reports, storage, Telegram Phase 2, cron)
lib/services              business logic shared by web, admin and the future Telegram channel
lib/db                    Supabase clients + in-memory demo database with the same query API
lib/auth                  session, roles → permissions
supabase/migrations       schema, RLS, workflow functions, storage buckets
supabase/full-setup.sql   all migrations in one repeatable file for the SQL Editor (npm run db:bundle)
messages/{uz,en,ru,zh-Hans,kk,ky,tg,kaa}.json  all UI text
docs/                     architecture, database, deployment, Telegram integration
```

## Documentation

- [Administrator setup and guide](docs/ADMIN_GUIDE.md)
- [Changelog](CHANGELOG.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database & security model](docs/DATABASE.md)
- [Deployment (Supabase + Vercel)](docs/DEPLOYMENT.md)
- [Telegram integration (Phase 2)](docs/TELEGRAM_INTEGRATION.md)

## Content integrity

The platform ships **without** invented university achievements, startup success stories, investment amounts,
partner agreements, mentor identities, patents, contact details, phone numbers, emails or social accounts.
The ten incubation programs are seeded as **drafts** (“proposed”) and must be reviewed and published by an
administrator. Contact details and social links are empty until entered in **Admin → Settings**.
