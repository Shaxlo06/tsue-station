/** Everything the admin panel and the services address in the database must exist in the real SQL schema. */
import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { RESOURCES } from "@/lib/admin/resources";
import { buildFullSetup } from "../../scripts/build-full-setup.mjs";

const columns = new Map<string, Set<string>>();
const checks = new Map<string, string>();

let db: PGlite;

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz, created_at timestamptz);
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid, bucket_id text); alter table storage.objects enable row level security;`);
  await db.exec(buildFullSetup());
  for (const r of (await db.query<{ t: string; c: string }>(`select table_name::text t, column_name::text c from information_schema.columns where table_schema = 'public'`)).rows) (columns.get(r.t) ?? columns.set(r.t, new Set()).get(r.t)!).add(r.c);
  for (const r of (await db.query<{ t: string; d: string }>(`select conrelid::regclass::text t, pg_get_constraintdef(oid) d from pg_constraint where contype = 'c'`)).rows) checks.set(r.t, `${checks.get(r.t) ?? ""}\n${r.d}`);
}, 60_000);

describe("schema contract", () => {
  it("admin resources only use existing tables, columns and allowed values", () => {
    const problems: string[] = [];
    for (const def of Object.values(RESOURCES)) {
      const cols = columns.get(def.table);
      if (!cols) {
        problems.push(`${def.key}: table ${def.table}`);
        continue;
      }
      const virtual = new Set(def.fields.filter((f) => f.virtual).map((f) => f.name));
      const used = [...def.fields.map((f) => f.name), ...def.list, ...(def.searchCols ?? []), def.titleField, def.orderBy.col, ...(def.filter ? [def.filter.col] : []), "id"];
      for (const c of new Set(used)) if (!virtual.has(c) && !cols.has(c)) problems.push(`${def.key}: column ${def.table}.${c}`);
      for (const f of def.fields) {
        if (f.relation && !(columns.get(f.relation.table)?.has(f.relation.value) && columns.get(f.relation.table)?.has(f.relation.label))) problems.push(`${def.key}: relation ${f.name}`);
        const check = checks.get(def.table)?.split("\n").find((d) => new RegExp(`\\(${f.name} = ANY`).test(d));
        if (f.type === "select" && !f.virtual && check) for (const o of f.options ?? []) if (!check.includes(`'${o}'`)) problems.push(`${def.key}: ${f.name} = ${o}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("queries in the code only use existing tables and columns", () => {
    const problems = new Set<string>();
    let seen = 0;
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
    for (const file of [...walk("lib"), ...walk("app")]) {
      const source = fs.readFileSync(file, "utf8");
      for (const m of source.matchAll(/\.from\("(\w+)"\)([\s\S]*?)(?=\.from\(|;|\n\n|$)/g)) {
        const [, table, chain] = m;
        if (table.startsWith("demo_")) continue;
        seen++;
        const cols = columns.get(table);
        if (!cols) {
          problems.add(`${file}: table ${table}`);
          continue;
        }
        const names = [...chain.matchAll(/\.(?:eq|neq|in|is|not|gte|lte|gt|lt|ilike|like|order|contains)\(\s*"(\w+)"/g)].map((x) => x[1]);
        const select = chain.match(/^\s*\.select\(\s*"([^"]+)"/)?.[1];
        if (select && !select.includes("(")) names.push(...select.split(",").map((x) => x.trim().split(":").pop()!).filter((x) => x !== "*"));
        const write = chain.match(/^\s*\.(?:insert|update|upsert)\(\s*\{([^{}]*)\}/)?.[1];
        if (write) names.push(...[...write.matchAll(/(?:^|,)\s*(\w+)\s*:/g)].map((x) => x[1]));
        for (const n of names) if (!cols.has(n)) problems.add(`${file}: ${table}.${n}`);
      }
    }
    expect(seen).toBeGreaterThan(150);
    expect([...problems]).toEqual([]);
  });
});

describe("ecosystem organizations", () => {
  it("the migration inserts exactly the list used as fallback, none of them as a partner", async () => {
    const { ECOSYSTEM_SEED } = await import("@/lib/ecosystem");
    const { rows } = await db.query<Record<string, unknown>>(`select slug, short_name, name, description, website, category from public.ecosystem_organizations order by sort_order`);
    expect(rows).toEqual(ECOSYSTEM_SEED);
    expect((await db.query(`select 1 from public.ecosystem_organizations where is_confirmed_partner`)).rows).toEqual([]);
  });

  it("an organization deleted by the administrator does not return when the setup runs again", async () => {
    await db.exec(`delete from public.ecosystem_organizations where slug = 'uzvc'`);
    await db.exec(buildFullSetup());
    expect((await db.query(`select 1 from public.ecosystem_organizations where slug = 'uzvc'`)).rows).toEqual([]);
  });

  it("visitors never see hidden or draft organizations and cannot write", async () => {
    await db.exec(`update public.ecosystem_organizations set is_visible = false where slug = 'u-enter'; update public.ecosystem_organizations set status = 'draft' where slug = 'startup-garage'; set role anon;`);
    const seen = (await db.query<{ slug: string }>(`select slug from public.ecosystem_organizations`)).rows.map((r) => r.slug);
    await expect(db.query(`update public.ecosystem_organizations set is_confirmed_partner = true`)).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
    expect(seen).toContain("uzcombinator");
    expect(seen).not.toContain("u-enter");
    expect(seen).not.toContain("startup-garage");
  });
});
