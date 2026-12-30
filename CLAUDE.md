# TSUE STATION

Next.js 16 (App Router) + Supabase platform for the startup ecosystem of Tashkent State University of Economics.
Production: https://tsue-station.uz (fallback host https://tsue-station.vercel.app). See also @AGENTS.md.

## Workflow for every completed task

1. Implement, then review your own diff.
2. `npm run check` (lint, typecheck, tests, production build). Never push a failing build.
3. Commit with a descriptive message, push, and let Vercel deploy `main`.
4. Open the live site and verify the change. Report: what changed, migrations, commit, push, deployment, tests, blockers.

- `main` is the production branch. No force-push. Preserve unrelated work in the tree.
- Apply database migrations **before** deploying code that needs them. Migrations are additive; never reset the
  production database, drop tables or delete data without the owner's explicit approval.
- Migrations must be repeatable. After editing them run `npm run db:bundle`. Check what the live database really contains
  before handing over SQL.
- The super administrator's address comes only from the owner, in their own words. Never infer it from git, account or
  session data, and never put it into a file before they have confirmed it.
- Never claim a migration, push, deployment or domain change succeeded without checking it.
- Secrets live only in Vercel / `.env.local`. Never commit or print them, never expose the service role key to the client,
  never disable RLS to get past a permission error.

## Rules that are easy to break

- Interface text goes into `messages/{uz,en,ru}.json` with identical keys (`npm run i18n:check`). Uzbek is the default
  locale and has no URL prefix.
- Never invent statistics, achievements, partners, contacts or dates. Unapproved content stays a draft.
- Startup cards: `components/cards/startup-card.tsx` is shared by the site and the admin preview. The external link must
  stay a sibling of the stretched card link, never a child of it.
- Forms use `submitWithoutReset` (`components/forms/submit.ts`); a plain `action={...}` makes React wipe the user's input.
- Admin CRUD is declarative: add fields in `lib/admin/resources.ts`. Every write checks permissions on the server
  (`lib/auth/permissions.ts`) in addition to RLS.
- Motion: the list of what moves where is at the top of "motion" in `app/globals.css`; every section has its own idea, do not
  reuse one for another. Three.js (`hero-scene.ts`), GSAP (`gsap.ts`) and Lenis are only ever loaded with `import()` after the
  page is up. `.hero-globe` in globals.css alone decides where the globe stands; the scene reads it. After changing the scene,
  capture `public/globe/still.webp` again (it is shown before and instead of WebGL). 2D scenes use `useCanvas`. Endless CSS
  animations need `data-loop` (paused off screen); everything must stay readable with reduced motion, without JavaScript and
  with the footer switch off.
- `public/globe/` comes from `scripts/make-globe.mjs`, the blurred building photo from `scripts/make-hero-photo.mjs`.
- Organization logos: official files only, listed in `ECOSYSTEM_LOGOS` (`lib/ecosystem.ts`); an upload in the admin replaces them.
  Never redraw, recolour or generate one.
- The public site shows no statistics counters. Homepage sections without published content are left out.
- `ecosystem_organizations` are not partners unless `is_confirmed_partner` is set. `lib/ecosystem.ts` and the migration hold
  the same list (tested).
- Type: Cabin, with Fira Sans for Cyrillic. Hero 32-60px, section titles 24-38px, text 14-16px. No black: `--ink` is navy.
- The Telegram webhook host is pinned in `scripts/setup-telegram-webhook.mjs`; it runs in `postbuild` on Vercel Production.
