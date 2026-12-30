/**
 * Applies the real SQL migrations + seed to an embedded Postgres (PGlite) with minimal
 * Supabase stubs (auth schema, storage schema, anon/authenticated/service_role roles),
 * then checks triggers, RLS isolation and the transactional workflow functions.
 */
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const STUBS = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select current_user::text $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
`;

let db: PGlite;
const U = { applicant: "11111111-1111-4111-8111-111111111111", other: "22222222-2222-4222-8222-222222222222", admin: "33333333-3333-4333-8333-333333333333", expert: "44444444-4444-4444-8444-444444444444" };

async function as<T>(role: "anon" | "authenticated" | "service_role", uid: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(STUBS);
  const dir = path.join(process.cwd(), "supabase", "migrations");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
  }
  await db.exec(fs.readFileSync(path.join(process.cwd(), "supabase", "seed.sql"), "utf8"));
  // grants Supabase applies by default to API roles
  await db.exec(`grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
    grant select on all tables in schema public to anon;`);
  // re-apply column-level restrictions after the broad grant above (mirrors Supabase defaults + migration)
  await db.exec(`revoke select on public.mentors, public.investors from anon;`);
  const sec = fs.readFileSync(path.join(dir, "20261217000002_security.sql"), "utf8");
  for (const line of sec.split("\n").filter((l) => /^grant select \(.*\) on public\.(mentors|investors) to anon;/.test(l))) await db.exec(line);
  for (const [k, id] of Object.entries(U)) await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${k}@test.uz`, { full_name: k }]);
  await db.query(`insert into public.user_roles (profile_id, role_code) values ($1, 'admin'), ($2, 'expert')`, [U.admin, U.expert]);
}, 120_000);

afterAll(async () => db?.close());

describe("SQL migrations", () => {
  it("creates all core tables", async () => {
    const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from information_schema.tables where table_schema = 'public'`);
    expect(rows[0].n).toBeGreaterThanOrEqual(45);
  });

  it("enables RLS on every public table", async () => {
    const { rows } = await db.query<{ relname: string }>(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(rows.map((r) => r.relname)).toEqual([]);
  });

  it("new auth users get a profile and ONLY the applicant role", async () => {
    const { rows } = await db.query<{ role_code: string }>(`select role_code from public.user_roles where profile_id = $1`, [U.applicant]);
    expect(rows.map((r) => r.role_code)).toEqual(["applicant"]);
    const p = await db.query(`select id from public.profiles where id = $1`, [U.applicant]);
    expect(p.rows).toHaveLength(1);
  });

  it("seeds the 100-point evaluation criteria and keeps proposed programs as drafts", async () => {
    const c = await db.query<{ total: number }>(`select sum(max_points)::int as total from public.evaluation_criteria where is_active`);
    expect(c.rows[0].total).toBe(100);
    const p = await db.query<{ status: string }>(`select distinct status from public.programs`);
    expect(p.rows.map((r) => r.status)).toEqual(["draft"]);
  });

  it("users cannot grant themselves roles", async () => {
    await expect(as("authenticated", U.applicant, () => db.query(`insert into public.user_roles (profile_id, role_code) values ($1, 'super_admin')`, [U.applicant]))).rejects.toThrow();
  });

  it("applicants only see their own applications", async () => {
    await as("authenticated", U.applicant, () => db.query(`insert into public.applications (applicant_id, reference_no, status, project_name) values ($1, 'TS-2026-AAAAAA', 'draft', 'Mine')`, [U.applicant]));
    await as("authenticated", U.other, () => db.query(`insert into public.applications (applicant_id, reference_no, status, project_name) values ($1, 'TS-2026-BBBBBB', 'draft', 'Theirs')`, [U.other]));
    const mine = await as("authenticated", U.applicant, () => db.query<{ project_name: string }>(`select project_name from public.applications`));
    expect(mine.rows.map((r) => r.project_name)).toEqual(["Mine"]);
    const anon = await as("anon", null, () => db.query(`select id from public.applications`));
    expect(anon.rows).toHaveLength(0);
    const staff = await as("authenticated", U.admin, () => db.query(`select id from public.applications`));
    expect(staff.rows.length).toBeGreaterThanOrEqual(2);
  });

  it("applicants cannot change status directly or create submitted applications", async () => {
    await expect(as("authenticated", U.applicant, () => db.query(`insert into public.applications (applicant_id, reference_no, status) values ($1, 'TS-2026-CCCCCC', 'approved')`, [U.applicant]))).rejects.toThrow();
  });

  it("change_application_status is atomic: history + notification + unpublished project on approval", async () => {
    const { rows } = await db.query<{ id: string }>(`select id from public.applications where reference_no = 'TS-2026-AAAAAA'`);
    const id = rows[0].id;
    for (const to of ["submitted", "under_review", "approved"]) {
      await db.query(`select public.change_application_status($1, $2, $3, null)`, [id, to, to === "submitted" ? U.applicant : U.admin]);
    }
    const app = await db.query<{ status: string; project_id: string }>(`select status, project_id from public.applications where id = $1`, [id]);
    expect(app.rows[0].status).toBe("approved");
    const project = await db.query<{ is_published: boolean; owner_id: string }>(`select is_published, owner_id from public.projects where id = $1`, [app.rows[0].project_id]);
    expect(project.rows[0]).toEqual({ is_published: false, owner_id: U.applicant });
    const hist = await db.query(`select 1 from public.project_status_history where application_id = $1`, [id]);
    expect(hist.rows).toHaveLength(3);
    const notes = await db.query(`select 1 from public.notifications where profile_id = $1`, [U.applicant]);
    expect(notes.rows.length).toBeGreaterThanOrEqual(3);
    // unpublished projects are invisible to anon, visible to owner
    const anon = await as("anon", null, () => db.query(`select id from public.projects`));
    expect(anon.rows).toHaveLength(0);
    const owner = await as("authenticated", U.applicant, () => db.query(`select id from public.projects`));
    expect(owner.rows).toHaveLength(1);
  });

  it("workflow functions are not executable by API roles", async () => {
    const { rows } = await db.query<{ id: string }>(`select id from public.applications where reference_no = 'TS-2026-BBBBBB'`);
    await expect(as("authenticated", U.other, () => db.query(`select public.change_application_status($1, 'approved', $2, null)`, [rows[0].id, U.other]))).rejects.toThrow();
  });

  it("anon cannot read private mentor/investor columns", async () => {
    await expect(as("anon", null, () => db.query(`select email from public.mentors`))).rejects.toThrow();
    const ok = await as("anon", null, () => db.query(`select id, full_name from public.mentors`));
    expect(ok.rows).toEqual([]);
  });

  it("anon gets empty results (not errors) on protected tables", async () => {
    for (const table of ["investment_requests", "partner_projects", "project_members", "evaluations", "notifications", "programs"]) {
      const r = await as("anon", null, () => db.query(`select * from public.${table}`));
      expect(r.rows, table).toEqual([]);
    }
  });

  it("submitted evaluations are immutable", async () => {
    const { rows } = await db.query<{ id: string }>(`select id from public.applications where reference_no = 'TS-2026-BBBBBB'`);
    const ev = await db.query<{ id: string }>(`insert into public.evaluations (application_id, expert_id, status) values ($1, $2, 'assigned') returning id`, [rows[0].id, U.expert]);
    await db.query(`update public.evaluations set status = 'submitted', total_score = 70, submitted_at = now() where id = $1`, [ev.rows[0].id]);
    await expect(db.query(`update public.evaluations set total_score = 99 where id = $1`, [ev.rows[0].id])).rejects.toThrow();
  });

  it("station_platform: starting content is unpublished and invisible to anon", async () => {
    const slugs = ["tsue-virtual-mentor", "oqi", "foodscan-ai", "smart-pen", "mehnatstat-ai", "tsue-smart-map"];
    const all = await db.query<{ is_published: boolean }>(`select is_published from public.projects where slug = any($1)`, [slugs]);
    expect(all.rows).toHaveLength(6);
    expect(all.rows.every((r) => !r.is_published)).toBe(true);
    expect((await as("anon", null, () => db.query(`select id from public.projects where slug = any($1)`, [slugs]))).rows).toEqual([]);
    expect((await as("anon", null, () => db.query(`select id from public.competitions`))).rows).toEqual([]);
  });

  it("station_platform: publication guard, link check and anon visibility", async () => {
    await db.query(`update public.projects set is_archived = true, is_featured = true where slug = 'oqi'`);
    let r = await db.query<{ is_featured: boolean; is_archived: boolean; published_at: string | null }>(`select is_featured, is_archived, published_at from public.projects where slug = 'oqi'`);
    expect(r.rows[0]).toMatchObject({ is_featured: false, is_archived: true, published_at: null });
    await db.query(`update public.projects set is_published = true where slug = 'oqi'`);
    r = await db.query(`select is_featured, is_archived, published_at from public.projects where slug = 'oqi'`);
    expect(r.rows[0].is_archived).toBe(false);
    expect(r.rows[0].published_at).not.toBeNull();
    expect((await as("anon", null, () => db.query(`select slug from public.projects where slug = 'oqi'`))).rows).toHaveLength(1);
    await expect(db.query(`update public.projects set github_url = 'javascript:alert(1)' where slug = 'oqi'`)).rejects.toThrow();
    await as("anon", null, async () => { await db.query(`update public.projects set name = 'x' where slug = 'oqi'`).catch(() => undefined); });
    expect((await db.query<{ name: string }>(`select name from public.projects where slug = 'oqi'`)).rows[0].name).toBe("O‘QI");
  });

  it("station_platform: competition entries and scores are private and validated", async () => {
    const c = (await db.query<{ id: string }>(`insert into public.competitions (slug, status) values ('t-comp', 'published') returning id`)).rows[0].id;
    const other = (await db.query<{ id: string }>(`insert into public.competitions (slug, status) values ('t-comp-2', 'published') returning id`)).rows[0].id;
    const crit = (await db.query<{ id: string }>(`insert into public.competition_criteria (competition_id, max_points) values ($1, 10) returning id`, [c])).rows[0].id;
    const jury = (await db.query<{ id: string }>(`insert into public.competition_jury (competition_id, full_name) values ($1, 'J') returning id`, [c])).rows[0].id;
    const foreignJury = (await db.query<{ id: string }>(`insert into public.competition_jury (competition_id, full_name) values ($1, 'K') returning id`, [other])).rows[0].id;
    const add = `insert into public.competition_applications (reference_no, competition_id, profile_id, full_name, email, project_name, description) values ($1, $2, $3, 'A', 'a@test.uz', 'P', 'D') returning id`;
    const app = (await db.query<{ id: string }>(add, ["TC-1", c, U.applicant])).rows[0].id;
    await expect(db.query(add, ["TC-2", c, U.applicant])).rejects.toThrow();
    const score = `insert into public.competition_scores (application_id, criterion_id, jury_id, points) values ($1, $2, $3, $4)`;
    await expect(db.query(score, [app, crit, jury, 11])).rejects.toThrow();
    await expect(db.query(score, [app, crit, foreignJury, 5])).rejects.toThrow();
    await db.query(score, [app, crit, jury, 8]);
    const seen = (uid: string, table: string) => as("authenticated", uid, async () => (await db.query(`select id from public.${table}`)).rows.length);
    expect(await seen(U.applicant, "competition_applications")).toBe(1);
    expect(await seen(U.other, "competition_applications")).toBe(0);
    expect(await seen(U.applicant, "competition_scores")).toBe(0);
    expect(await seen(U.admin, "competition_scores")).toBe(1);
    expect((await as("anon", null, () => db.query(`select id from public.competition_applications`))).rows).toEqual([]);
    await expect(as("authenticated", U.other, () => db.query(add, ["TC-3", c, U.other]))).rejects.toThrow();
  });

  it("station_platform: the migration can be applied twice without changing data", async () => {
    const before = await db.query(`select slug, name, is_published from public.projects order by slug`);
    await db.exec(fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", "20261230000001_station_platform.sql"), "utf8"));
    expect((await db.query(`select slug, name, is_published from public.projects order by slug`)).rows).toEqual(before.rows);
  });
});
