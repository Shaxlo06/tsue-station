/** The one-file setup (supabase/full-setup.sql) on every starting state the live database can be in. */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { buildFullSetup } from "../../scripts/build-full-setup.mjs";

const OWNER = "owner@test.uz";
const sql = buildFullSetup();
const template = (f: string) => fs.readFileSync(path.join(process.cwd(), "supabase", f), "utf8");
const read = (f: string) => fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", f), "utf8");

/** Like Supabase: "deployer" (the SQL Editor's postgres role) is no superuser and does not own auth/storage tables. */
async function database({ defaultPrivileges }: { defaultPrivileges: boolean }) {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`
    create extension pgcrypto;
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create role deployer nologin bypassrls;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to deployer, anon, authenticated, service_role;
    grant select, references, trigger on auth.users to deployer;
    grant select, insert on storage.buckets to deployer;
    grant usage, create on schema public to deployer with grant option;
    ${defaultPrivileges ? "alter default privileges for role deployer in schema public grant all on tables to anon, authenticated, service_role;" : ""}
  `);
  const run = async (text: string) => {
    await db.exec("set role deployer");
    try {
      return await db.exec(text);
    } catch (e) {
      await db.exec("rollback").catch(() => undefined);
      throw e;
    } finally {
      await db.exec("reset role");
    }
  };
  const as = async (role: string, uid: string | null, query: string) => {
    await db.exec(`select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${role}`);
    try {
      return (await db.query(query)).rows as Record<string, unknown>[];
    } finally {
      await db.exec("reset role");
    }
  };
  const addUser = async (email: string, confirmed: boolean) => (await db.query<{ id: string }>(`insert into auth.users (email, email_confirmed_at) values ($1, ${confirmed ? "now()" : "null"}) returning id`, [email])).rows[0].id;
  return { db, run, as, addUser };
}

const objects = (db: PGlite) =>
  db.query(`
    select 'table' as kind, table_name::text as name, string_agg(column_name || ':' || data_type, ',' order by column_name) as def from information_schema.columns where table_schema = 'public' group by table_name
    union all select 'policy', tablename || '.' || policyname, coalesce(qual, '') || '|' || coalesce(with_check, '') from pg_policies
    union all select 'index', indexname, indexdef from pg_indexes where schemaname = 'public'
    union all select 'trigger', tgrelid::regclass::text || '.' || tgname, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal
    union all select 'function', p.oid::regprocedure::text, md5(prosrc) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
    union all select 'constraint', conrelid::regclass::text || '.' || conname, pg_get_constraintdef(c.oid) from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'public'
    union all select 'grant', table_name || '.' || grantee || '.' || privilege_type, '' from information_schema.role_table_grants where table_schema = 'public'
    order by 1, 2`).then((r) => r.rows);

describe("full-setup.sql", { timeout: 60_000 }, () => {
  it("is in sync with the migrations and never grants administrator rights", () => {
    const committed = fs.readFileSync(path.join(process.cwd(), "supabase", "full-setup.sql"), "utf8").replace(/\r\n/g, "\n");
    expect(committed).toBe(buildFullSetup());
    expect(committed).not.toMatch(/values \([^)]*'(super_admin|admin|incubation_manager)'\)/);
    for (const f of ["grant-super-admin.sql", "revoke-admin.sql"]) expect(template(f)).not.toMatch(/[\w.]+@[\w.]+/);
  });

  it("never drops tables or columns and deletes no rows outside function bodies", () => {
    const withoutBodies = sql.replace(/\$\$[\s\S]*?\$\$/g, "");
    expect(withoutBodies).not.toMatch(/\b(drop\s+(table|column|schema|type)|truncate|delete\s+from)\b/i);
  });

  it.each([true, false])("sets up an empty database and can be repeated (default privileges: %s)", async (defaultPrivileges) => {
    const { db, run } = await database({ defaultPrivileges });
    await run(sql);
    const first = await objects(db);
    expect(first.filter((o) => (o as { kind: string }).kind === "table")).toHaveLength(59);
    await run(sql);
    await run(sql);
    expect(await objects(db)).toEqual(first);
    const rls = await db.query(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and relkind = 'r' and not relrowsecurity`);
    expect(rls.rows).toEqual([]);
    expect((await db.query(`select id from storage.buckets order by id`)).rows).toEqual([{ id: "application-documents" }, { id: "public-media" }]);
  });

  it("completes a database that only has the Telegram bot, keeping its data and earlier accounts", async () => {
    const { db, run, addUser } = await database({ defaultPrivileges: true });
    await run(read("20261217000005_telegram_survey.sql"));
    const early = await addUser("early@test.uz", true);
    await db.exec(`insert into public.telegram_users (telegram_user_id, telegram_chat_id, full_name) values ('77', '77', 'Bot User');
      update public.survey_questions set prompt_uz = 'Tahrirlangan' where question_key = 'student_group';
      create table public.unrelated (id int); insert into public.unrelated values (1);`);
    await run(sql);
    expect((await db.query(`select full_name from public.telegram_users`)).rows).toEqual([{ full_name: "Bot User" }]);
    expect((await db.query(`select prompt_uz from public.survey_questions where question_key = 'student_group'`)).rows).toEqual([{ prompt_uz: "Tahrirlangan" }]);
    expect((await db.query(`select relrowsecurity from pg_class where relname = 'unrelated'`)).rows).toEqual([{ relrowsecurity: false }]);
    expect((await db.query(`select role_code from public.user_roles where profile_id = $1`, [early])).rows).toEqual([{ role_code: "applicant" }]);
  });

  it("keeps edited content when repeated", async () => {
    const { db, run } = await database({ defaultPrivileges: true });
    await run(sql);
    await db.exec(`update public.projects set name = 'Yangi nom', is_published = true where slug = 'oqi';
      update public.site_settings set value = '{"email":"x"}' where key = 'contact'; update public.industries set name_uz = 'Boshqa nom' where code = 'ai';`);
    await run(sql);
    expect((await db.query(`select name, is_published from public.projects where slug = 'oqi'`)).rows).toEqual([{ name: "Yangi nom", is_published: true }]);
    expect((await db.query(`select value from public.site_settings where key = 'contact'`)).rows).toEqual([{ value: { email: "x" } }]);
    expect((await db.query(`select name_uz from public.industries where code = 'ai'`)).rows).toEqual([{ name_uz: "Boshqa nom" }]);
  });

  it("changes nothing when any statement fails", async () => {
    const { db, run } = await database({ defaultPrivileges: true });
    await expect(run(sql.replace("\ncommit;", "\nselect 1/0;\ncommit;"))).rejects.toThrow();
    expect((await db.query(`select 1 from information_schema.tables where table_schema = 'public'`)).rows).toEqual([]);
  });

  it("revoke-admin.sql removes only administrator roles of one account and grants nothing", async () => {
    const { db, run, addUser } = await database({ defaultPrivileges: true });
    await run(sql);
    const wrong = await addUser("Wrong@test.uz", true);
    const mentor = await addUser("mentor@test.uz", true);
    await db.query(`insert into public.user_roles (profile_id, role_code) values ($1, 'super_admin'), ($1, 'admin'), ($2, 'mentor')`, [wrong, mentor]);
    const revoke = template("revoke-admin.sql").replace("ACCOUNT_EMAIL", "wrong@test.uz");
    const first = (await run(revoke)).at(-1)!.rows;
    expect(first).toMatchObject([
      { user_uuid: wrong, roles_now: "applicant", revoked_just_now: "admin, super_admin" },
      { user_uuid: mentor, roles_now: "applicant, mentor", revoked_just_now: "-" },
    ]);
    expect((await run(revoke)).at(-1)!.rows).toMatchObject([{ roles_now: "applicant", revoked_just_now: "-" }, { roles_now: "applicant, mentor" }]);
    expect((await db.query(`select 1 from public.user_roles where role_code in ('super_admin', 'admin')`)).rows).toEqual([]);
    expect((await db.query(`select 1 from auth.users`)).rows).toHaveLength(2);
  });

  it("grant-super-admin.sql leaves the owner as the only super administrator, enforced by the database", async () => {
    const { db, run, as, addUser } = await database({ defaultPrivileges: true });
    await run(sql);
    await db.exec("drop index public.user_roles_single_super_admin"); // the live database before this change
    const wrong = await addUser("wrong@test.uz", true);
    const owner = await addUser(OWNER, true);
    await db.query(`insert into public.user_roles (profile_id, role_code) values ($1, 'super_admin')`, [wrong]);
    await expect(run(template("grant-super-admin.sql"))).rejects.toThrow(/no account is registered/);
    const result = (await run(template("grant-super-admin.sql").replace("OWNER_EMAIL", OWNER))).at(-1)!.rows;
    expect(result).toMatchObject([{ user_uuid: owner, role_code: "super_admin" }]);
    await expect(db.query(`insert into public.user_roles (profile_id, role_code) values ($1, 'super_admin')`, [wrong])).rejects.toThrow(/user_roles_single_super_admin/);
    for (const q of [`insert into public.user_roles (profile_id, role_code) values ('${wrong}', 'super_admin')`, `update public.profiles set email = '${OWNER}'`]) await expect(as("authenticated", wrong, q)).rejects.toThrow(/permission denied/);
  });

  it("grant-super-admin.sql binds the role to one confirmed UUID and otherwise changes nothing", async () => {
    const { db, run, as, addUser } = await database({ defaultPrivileges: true });
    await run(sql);
    const grant = template("grant-super-admin.sql").replace("OWNER_EMAIL", OWNER);
    const roles = async () => (await db.query(`select profile_id, role_code from public.user_roles order by role_code, profile_id`)).rows;
    const other = await addUser("other@test.uz", true);
    await db.query(`update public.profiles set email = $1 where id = $2`, [OWNER, other]);
    const before = await roles();
    await expect(run(grant)).rejects.toThrow(/no account is registered/);
    const owner = await addUser("Owner@Test.uz", false);
    await expect(run(grant)).rejects.toThrow(/not confirmed/);
    expect((await roles()).length).toBe(before.length + 1); // only the owner's own applicant role
    await db.query(`update auth.users set email_confirmed_at = now() where id = $1`, [owner]);
    await run(grant);
    const result = (await run(grant)).at(-1)!.rows;
    expect(result).toMatchObject([{ user_uuid: owner, email: "Owner@Test.uz", role_code: "super_admin", is_active: true }]);
    expect((await db.query(`select 1 from public.audit_logs`)).rows).toHaveLength(1);
    // the role follows the UUID, not the address
    await db.query(`update auth.users set email = 'new@test.uz' where id = $1`, [owner]);
    await db.query(`update auth.users set email = $1 where id = $2`, [OWNER, other]);
    expect(await as("authenticated", owner, `select public.is_staff() as s`)).toEqual([{ s: true }]);
    expect(await as("authenticated", other, `select public.is_staff() as s`)).toEqual([{ s: false }]);
  });

  it.each([true, false])("API roles get exactly the access the website needs (default privileges: %s)", async (defaultPrivileges) => {
    const { db, run, as, addUser } = await database({ defaultPrivileges });
    await run(sql);
    const user = await addUser("u@test.uz", true);
    await db.exec(`update public.projects set is_published = true where slug = 'oqi';
      insert into public.mentors (slug, full_name, email, status) values ('m', 'M', 'private@test.uz', 'published');`);
    for (const role of ["anon", "authenticated"]) {
      const uid = role === "anon" ? null : user;
      expect(await as(role, uid, `select slug from public.projects`)).toEqual([{ slug: "oqi" }]);
      expect(await as(role, uid, `select slug, full_name, bio from public.mentors`)).toHaveLength(1);
      await expect(as(role, uid, `select email from public.mentors`)).rejects.toThrow(/permission denied/);
      expect(await as(role, uid, `select code from public.industries`)).toHaveLength(12);
      for (const t of ["programs", "events", "news", "competitions", "competition_criteria", "competition_jury", "partners", "content_sections"]) expect(await as(role, uid, `select * from public.${t}`), t).toEqual([]);
      for (const t of ["contact_messages", "telegram_users", "notification_outbox"]) await expect(as(role, uid, `select * from public.${t}`), t).rejects.toThrow(/permission denied/);
      await expect(as(role, uid, `insert into public.news (slug) values ('x')`)).rejects.toThrow(/permission denied/);
    }
    expect(await as("authenticated", user, `select email from public.profiles`)).toEqual([{ email: "u@test.uz" }]);
    const tables = (await db.query<{ t: string }>(`select table_name::text as t from information_schema.tables where table_schema = 'public'`)).rows;
    for (const { t } of tables) await as("service_role", null, `select * from public.${t} limit 1`);
    await as("service_role", null, `insert into public.news (slug) values ('y') returning id`);
  });
});
