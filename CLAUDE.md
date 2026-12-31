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

- Interface text goes into `messages/{uz,en,ru,zh-Hans,kk,ky,tg,kaa}.json` with identical keys (`npm run i18n:check`). Uzbek is
  the default locale and has no URL prefix. Client components import from `lib/i18n/translate.ts`, never `lib/i18n/messages.ts`
  (all dictionaries). Database texts are jsonb per locale and fall back (`fallbackLocales`).
- Uzbek is written in the new Latin alphabet: ō ḡ ş ç (never o‘ g‘ sh ch), ’ for tutuq, always "startup", never "startap".
  `lib/i18n/uzbek.ts` holds the rule and the exempt words (brands, foreign words; add new brands with sh/ch there). Database texts
  are respelled when shown (`tr`, `modernIfUzbek`) and when saved in the admin; existing rows are not rewritten. Searches use `spellings`.
- The navbar holds the logo, five sections and one globe, nothing else. Login, dashboard, admin and apply links live in the footer.
- Never invent statistics, achievements, partners, contacts or dates. Unapproved content stays a draft.
- Startup cards: `components/cards/startup-card.tsx` is shared by the site and the admin preview. The external link must
  stay a sibling of the stretched card link, never a child of it.
- Forms use `submitWithoutReset` (`components/forms/submit.ts`); a plain `action={...}` makes React wipe the user's input.
- Admin CRUD is declarative: add fields in `lib/admin/resources.ts`. Every write checks permissions on the server
  (`lib/auth/permissions.ts`) in addition to RLS.
- Motion: overview at the top of "motion" in `app/globals.css`. GSAP, Lenis and three.js are only ever loaded with `import()` after
  the page is up. Endless CSS animations need `data-loop` (paused off screen); everything must stay readable with reduced
  motion, without JavaScript and with the footer switch off.
- 3D (`components/world`): one renderer for the whole homepage. `world.ts` draws each miniature and copies it into its `[data-scene]`,
  then draws the aircraft on the fixed layer. There is only ever one aircraft, and it is flown, never placed: `flight.ts`
  (physics, tested in `tests/unit/flight.test.ts`) steers it towards the track of the section, `routes.ts` lays the tracks (a new
  section gets its own figure there), `aircraft-model.ts` is the model, `aircraft.ts` renders it (motion blur, shadow, vapour,
  walls that hide it behind the headline and the miniatures). Text blocks have the class `above`, so it flies behind them;
  none of their parents may form a stacking context. Colours outside the palette belong in the 3D objects only.
- Homepage grounds: below the hero white and TSUE blue take turns (`ground()` in the homepage's page.tsx counts only the sections that are shown):
  no gradients, no off-white. `.ground-blue` in globals.css turns the text tokens white and gives them back inside white plates; on blue the
  organization logos stand on plates, never recoloured. The aircraft reads the ground from the class `on-dark`.
- "Biz bilan birga:", from an idea to a product, always on pure white (`components/landing/story.tsx`, `components/world/story.ts`): plays by itself, five seconds a stage; story.tsx keeps
  the time (position 0…5, 5 is 0 again) and the scene, the texts and the aircraft follow;
  a GSAP timeline is the score; `devices.ts` holds the objects, `screens.ts` what their screens show, `studio.ts` light, materials and the
  dissolving edge. The cards of the join section are `components/world/join.ts`, models and licences are in `public/models`.
  The campus, the homepage block "Imkoniyatlar" and the section "Ḡoyadan investitsiyagaça" (six rooms) were removed on the owner's request; the admin settings of the opportunities still exist.
- After changing a scene take the stills again: `scripts/capture-scenes.mjs` (they replace WebGL where it cannot run);
  after changing the aircraft `scripts/render-aircraft.mjs`.
- Blurred building photo: `scripts/make-hero-photo.mjs`.
- Organization logos: official files only, listed in `ECOSYSTEM_LOGOS` (`lib/ecosystem.ts`); an upload in the admin replaces them.
  Never redraw, recolour or generate one.
- The public site shows no statistics counters. Homepage sections without published content are left out.
- `ecosystem_organizations` are not partners unless `is_confirmed_partner` is set. `lib/ecosystem.ts` and the migration hold
  the same list (tested).
- Type: Geist (Latin and Cyrillic) and Noto Sans SC, both OFL, in `app/fonts`; after changing Chinese texts run
  `scripts/make-fonts.py`, which subsets it. Hero 36-76px, section titles 26-42px, text 15-17px. No black: `--ink` is navy.
- The Telegram webhook host is pinned in `scripts/setup-telegram-webhook.mjs`; it runs in `postbuild` on Vercel Production.
