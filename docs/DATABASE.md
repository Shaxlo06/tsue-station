# Database

PostgreSQL on Supabase. Migrations in `supabase/migrations/` (apply in filename order), reference data in
`supabase/full-setup.sql`. `npm test` applies all migrations to an embedded Postgres (PGlite) and
verifies triggers, RLS isolation and workflow functions (`tests/db/migrations.test.ts`).

| File | Contents |
| --- | --- |
| `20261217000001_schema.sql` | tables, constraints, indexes, `updated_at` triggers |
| `20261217000002_security.sql` | RLS on every table, role/ownership helper functions, policies, column-level grants |
| `20261217000003_workflow.sql` | new-user trigger, notification helper, `change_application_status`, `change_project_stage`, evaluation lock triggers |
| `20261217000004_storage.sql` | storage buckets and the public-media read policy |

## Tables (49)

**Reference & people** — `roles`, `applicant_categories`, `researcher_subtypes`, `industries`,
`organizations`, `faculties`, `departments`, `profiles` (1:1 with `auth.users`), `user_roles`.

**Applications & projects** — `applications` (confidential; status workflow, category-specific
`category_details` jsonb, integration fields), `application_documents` (private storage paths),
`program_applications`, `projects` (public profile, `is_published` / `is_featured`, created unpublished on
approval), `project_members`, `project_documents`, `project_status_history` (from/to, actor, comment,
notification status, timestamp — for both application status and project stage), `project_milestones`.

**Evaluation** — `experts`, `evaluation_criteria` (configurable, default 100 points), `evaluations`
(conflict of interest, recommendation, normalised total, `feedback_visible`), `evaluation_scores`.

**Mentorship** — `mentors` (public profile + private contacts), `mentor_assignments`,
`mentorship_sessions`, `mentorship_tasks`, `mentorship_messages`.

**Ecosystem** — `investors`, `investment_requests` (consent workflow), `partners`, `partner_projects`
(pilots, challenges, joint projects, dual education), `funding_records` (entered by staff, `is_verified`),
`commercialization_records`.

**Content** — `programs` (10 proposed programs seeded as `draft`), `competitions`, `events`,
`event_registrations`, `news`, `content_sections` (hero etc.), `site_settings` (contacts, socials, SEO,
upload limits — empty by default), `newsletter_subscribers`, `contact_messages`.

**System** — `notifications`, `notification_outbox`, `audit_logs`, `external_accounts`,
`account_link_codes`, `integration_settings`, `integration_events`.

Content tables share `status` (`draft` / `scheduled` / `published` / `archived`), `publish_at` and `is_demo`.
Public visibility is `public.is_content_visible(status, publish_at)`.

## Workflow

- **Application statuses**: `draft → submitted → under_review → expert_evaluation → approved | rejected`,
  plus `revision_requested` (comment required, applicant edits and resubmits) and `withdrawn`.
- **Project stages** (separate): `idea, validation, prototype, mvp, pilot, incubation, acceleration,
  investment_ready, funded, commercialized, scaling, archived`.
- `change_application_status(id, to, actor, comment)` runs in one transaction: validates the transition,
  updates the application, writes history, enqueues the notification (and outbox row for verified external
  accounts), records the notification status on the history row, writes the audit log and — on approval —
  creates the **unpublished** project with members. `EXECUTE` is granted to `service_role` only.
- Evaluations become immutable once `submitted` (trigger), scores of submitted evaluations cannot change.

## Security model

- RLS is enabled on **every** public table (verified by a test). The default is deny.
- Role checks use `has_any_role()` / `is_staff()`; ownership checks use `SECURITY DEFINER` helpers
  (`owns_application`, `owns_project`, `is_assigned_expert`, `is_project_mentor`, `owns_evaluation`,
  `is_investor_account`, `is_partner_account`). Helpers avoid policy recursion and never expose rows.
- Applicants read only their own applications/documents/history; experts read only assigned applications and,
  with a conflict of interest, not the documents; staff read everything; anon reads nothing confidential.
- Applicants can create only `draft` applications and edit only `draft` / `revision_requested` ones; status
  changes happen through the workflow function.
- `user_roles` is writable by staff only; new users receive only the `applicant` role (trigger).
- Anonymous visitors can select only public columns of `mentors` and `investors` (column grants); contacts
  stay private.
- Storage: `application-documents` is private (signed upload/download URLs issued by the server after
  authorization); `public-media` is publicly readable, written by the service role only.

## Applying

Either with the CLI:

```bash
supabase link --project-ref <ref>
supabase db push
```

or by pasting `supabase/full-setup.sql` into the SQL Editor. That file joins all migrations into one transaction. It works on
an empty database, on one that only has the Telegram tables, and when run again; it deletes no tables or rows. After changing
a migration run `npm run db:bundle` (a test fails when the file is out of date).

Reference data (roles, categories, criteria, draft programs) is a migration, because sign-up needs the `applicant` role.
Table privileges are explicit: the website writes with the service role only, browser roles can only read under RLS.

The first Super Admin: see [ADMIN_GUIDE.md](ADMIN_GUIDE.md).
