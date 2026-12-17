import { randomUUID } from "node:crypto";

/**
 * Minimal in-memory implementation of the subset of the supabase-js query builder used by the
 * services in lib/services. It lets the platform run locally (demo mode) and in tests without a
 * Supabase project, while production code paths use the real client with the same API.
 *
 * Supported: select (with {count, head}), insert, update, upsert, delete, eq, neq, in, is, gt, gte,
 * lt, lte, like, ilike, contains, or("a.eq.x,b.ilike.%y%"), not(col, "is", null), order, range,
 * limit, single, maybeSingle, rpc (registered TypeScript functions).
 */
export type Row = Record<string, unknown>;
export type Tables = Record<string, Row[]>;
export type DbError = { message: string; code?: string };
export type DbResult = { data: unknown; error: DbError | null; count: number | null };
export type RpcFn = (db: MemoryDb, args: Record<string, unknown>) => Promise<unknown> | unknown;

export interface MemoryOptions {
  load: () => Tables;
  save: (tables: Tables) => void;
  readOnly?: boolean;
  unique?: Record<string, string[][]>;
  rpcs?: Record<string, RpcFn>;
}

type Op = "select" | "insert" | "update" | "delete" | "upsert";

function likeToRegex(pattern: string, insensitive: boolean) {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
  return new RegExp(`^${escaped}$`, insensitive ? "is" : "s");
}

function cmp(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

function coerce(value: string): unknown {
  if (value === "null") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}

function parseOrExpression(expr: string): (row: Row) => boolean {
  // split on commas that are not inside parentheses
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of expr) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  if (current) parts.push(current);
  const preds = parts.map((part) => {
    const andMatch = part.match(/^and\((.*)\)$/);
    if (andMatch) {
      // and(a.eq.x,b.lte.y) — every sub-condition must hold (no nested groups)
      const subs = andMatch[1].split(",").map((p) => parseOrExpression(p));
      return (row: Row) => subs.every((s) => s(row));
    }
    const [col, op, ...rest] = part.split(".");
    const raw = rest.join(".");
    switch (op) {
      case "eq":
        return (row: Row) => String(row[col]) === raw;
      case "neq":
        return (row: Row) => String(row[col]) !== raw;
      case "ilike":
        return (row: Row) => likeToRegex(raw, true).test(String(row[col] ?? ""));
      case "like":
        return (row: Row) => likeToRegex(raw, false).test(String(row[col] ?? ""));
      case "is":
        return (row: Row) => (row[col] ?? null) === coerce(raw);
      case "gte":
        return (row: Row) => cmp(row[col], raw) >= 0;
      case "lte":
        return (row: Row) => cmp(row[col], raw) <= 0;
      case "in": {
        const values = raw.replace(/^\(|\)$/g, "").split(",");
        return (row: Row) => values.includes(String(row[col]));
      }
      default:
        throw new Error(`MemoryDb: unsupported or() operator ${op}`);
    }
  });
  return (row) => preds.some((p) => p(row));
}

export class MemoryDb {
  constructor(private readonly opts: MemoryOptions) {}

  get tables(): Tables {
    return this.opts.load();
  }

  table(name: string): Row[] {
    const t = this.tables;
    if (!t[name]) t[name] = [];
    return t[name];
  }

  get readOnly() {
    return Boolean(this.opts.readOnly);
  }

  uniqueKeys(table: string) {
    return this.opts.unique?.[table] ?? [];
  }

  persist() {
    if (!this.opts.readOnly) this.opts.save(this.tables);
  }

  from(table: string) {
    return new MemoryQuery(this, table);
  }

  async rpc(name: string, args: Record<string, unknown> = {}): Promise<DbResult> {
    const fn = this.opts.rpcs?.[name];
    if (!fn) return { data: null, error: { message: `rpc ${name} not available`, code: "PGRST202" }, count: null };
    if (this.readOnly) return { data: null, error: { message: "Database not configured", code: "NOT_CONFIGURED" }, count: null };
    try {
      const data = await fn(this, args);
      this.persist();
      return { data, error: null, count: null };
    } catch (e) {
      return { data: null, error: { message: e instanceof Error ? e.message : String(e), code: (e as { code?: string }).code }, count: null };
    }
  }
}

export class MemoryQuery implements PromiseLike<DbResult> {
  private op: Op = "select";
  private filters: ((row: Row) => boolean)[] = [];
  private orders: { col: string; ascending: boolean; nullsFirst?: boolean }[] = [];
  private rangeFrom: number | null = null;
  private rangeTo: number | null = null;
  private limitN: number | null = null;
  private wantCount = false;
  private head = false;
  private returning = false;
  private singleMode: "single" | "maybe" | null = null;
  private payload: Row[] = [];
  private patch: Row = {};
  private onConflict: string[] = [];
  private columns: string[] | null = null; // null = all columns ("*")

  constructor(private readonly db: MemoryDb, private readonly tableName: string) {}

  select(columns = "*", options?: { count?: "exact" | "planned" | "estimated"; head?: boolean }) {
    // Column projection mirrors PostgREST so demo mode never returns more columns than requested.
    const cols = columns.split(",").map((c) => c.trim()).filter(Boolean);
    this.columns = cols.includes("*") ? null : cols;
    if (this.op === "select") {
      this.wantCount = Boolean(options?.count);
      this.head = Boolean(options?.head);
    } else this.returning = true;
    return this;
  }
  insert(values: Row | Row[]) {
    this.op = "insert";
    this.payload = Array.isArray(values) ? values : [values];
    return this;
  }
  upsert(values: Row | Row[], options?: { onConflict?: string }) {
    this.op = "upsert";
    this.payload = Array.isArray(values) ? values : [values];
    this.onConflict = (options?.onConflict ?? "id").split(",").map((s) => s.trim());
    return this;
  }
  update(values: Row) {
    this.op = "update";
    this.patch = values;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(col: string, value: unknown) {
    this.filters.push((r) => (r[col] ?? null) === (value ?? null) || (r[col] !== undefined && r[col] !== null && String(r[col]) === String(value)));
    return this;
  }
  neq(col: string, value: unknown) {
    this.filters.push((r) => String(r[col]) !== String(value));
    return this;
  }
  in(col: string, values: readonly unknown[]) {
    const set = new Set(values.map(String));
    this.filters.push((r) => set.has(String(r[col])));
    return this;
  }
  is(col: string, value: null | boolean) {
    this.filters.push((r) => (r[col] ?? null) === value);
    return this;
  }
  gt(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && cmp(r[col], v) > 0);
    return this;
  }
  gte(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && cmp(r[col], v) >= 0);
    return this;
  }
  lt(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && cmp(r[col], v) < 0);
    return this;
  }
  lte(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && cmp(r[col], v) <= 0);
    return this;
  }
  like(col: string, pattern: string) {
    const re = likeToRegex(pattern, false);
    this.filters.push((r) => re.test(String(r[col] ?? "")));
    return this;
  }
  ilike(col: string, pattern: string) {
    const re = likeToRegex(pattern, true);
    this.filters.push((r) => re.test(String(r[col] ?? "")));
    return this;
  }
  contains(col: string, values: unknown[]) {
    this.filters.push((r) => Array.isArray(r[col]) && values.every((v) => (r[col] as unknown[]).includes(v)));
    return this;
  }
  overlaps(col: string, values: unknown[]) {
    this.filters.push((r) => Array.isArray(r[col]) && values.some((v) => (r[col] as unknown[]).includes(v)));
    return this;
  }
  or(expression: string) {
    this.filters.push(parseOrExpression(expression));
    return this;
  }
  not(col: string, op: string, value: unknown) {
    if (op === "is") this.filters.push((r) => (r[col] ?? null) !== value);
    else if (op === "eq") this.filters.push((r) => String(r[col]) !== String(value));
    else if (op === "in") {
      const values = String(value).replace(/^\(|\)$/g, "").split(",");
      this.filters.push((r) => !values.includes(String(r[col])));
    } else throw new Error(`MemoryDb: unsupported not() operator ${op}`);
    return this;
  }
  order(col: string, options?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({ col, ascending: options?.ascending ?? true, nullsFirst: options?.nullsFirst });
    return this;
  }
  range(from: number, to: number) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }
  limit(n: number) {
    this.limitN = n;
    return this;
  }
  single() {
    this.singleMode = "single";
    return this;
  }
  maybeSingle() {
    this.singleMode = "maybe";
    return this;
  }
  abortSignal() {
    return this;
  }

  then<TResult1 = DbResult, TResult2 = never>(
    onfulfilled?: ((value: DbResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve()
      .then(() => this.execute())
      .then(onfulfilled, onrejected);
  }

  private matches(row: Row) {
    return this.filters.every((f) => f(row));
  }

  private clone<T>(v: T): T {
    return structuredClone(v);
  }

  private project(row: Row): Row {
    if (!this.columns) return this.clone(row);
    const out: Row = {};
    for (const c of this.columns) out[c] = row[c] === undefined ? null : this.clone(row[c]);
    return out;
  }

  private checkUnique(rows: Row[], candidate: Row, ignore?: Row): DbError | null {
    for (const cols of [["id"], ...this.db.uniqueKeys(this.tableName)]) {
      if (cols.some((c) => candidate[c] === null || candidate[c] === undefined)) continue;
      const dup = rows.find((r) => r !== ignore && cols.every((c) => String(r[c]) === String(candidate[c])));
      if (dup) return { message: `duplicate key value violates unique constraint (${this.tableName}: ${cols.join(",")})`, code: "23505" };
    }
    return null;
  }

  private finish(rows: Row[], count: number | null): DbResult {
    if (this.singleMode) {
      if (rows.length === 1) return { data: this.project(rows[0]), error: null, count };
      if (rows.length === 0 && this.singleMode === "maybe") return { data: null, error: null, count };
      return { data: null, error: { message: rows.length ? "multiple rows returned" : "no rows returned", code: "PGRST116" }, count };
    }
    return { data: rows.map((r) => this.project(r)), error: null, count };
  }

  private execute(): DbResult {
    const rows = this.db.table(this.tableName);
    const now = new Date().toISOString();
    if (this.op !== "select" && this.db.readOnly) {
      return { data: null, error: { message: "Database not configured", code: "NOT_CONFIGURED" }, count: null };
    }
    switch (this.op) {
      case "select": {
        let result = rows.filter((r) => this.matches(r));
        const count = this.wantCount ? result.length : null;
        for (const o of [...this.orders].reverse()) {
          result = [...result].sort((a, b) => {
            const an = a[o.col] == null;
            const bn = b[o.col] == null;
            if (an !== bn) return (an ? -1 : 1) * (o.nullsFirst ?? !o.ascending ? 1 : -1);
            const c = cmp(a[o.col], b[o.col]);
            return o.ascending ? c : -c;
          });
        }
        if (this.rangeFrom !== null && this.rangeTo !== null) result = result.slice(this.rangeFrom, this.rangeTo + 1);
        if (this.limitN !== null) result = result.slice(0, this.limitN);
        if (this.head) return { data: null, error: null, count };
        return this.finish(result, count);
      }
      case "insert": {
        const inserted: Row[] = [];
        for (const value of this.payload) {
          const row: Row = { id: randomUUID(), created_at: now, updated_at: now, ...this.clone(value) };
          const err = this.checkUnique([...rows, ...inserted], row);
          if (err) return { data: null, error: err, count: null };
          inserted.push(row);
        }
        rows.push(...inserted);
        this.db.persist();
        return this.returning ? this.finish(inserted, null) : { data: null, error: null, count: null };
      }
      case "upsert": {
        const out: Row[] = [];
        for (const value of this.payload) {
          const existing = rows.find((r) => this.onConflict.every((c) => String(r[c]) === String(value[c])));
          if (existing) {
            Object.assign(existing, this.clone(value), { updated_at: now });
            out.push(existing);
          } else {
            const row: Row = { id: randomUUID(), created_at: now, updated_at: now, ...this.clone(value) };
            const err = this.checkUnique(rows, row);
            if (err) return { data: null, error: err, count: null };
            rows.push(row);
            out.push(row);
          }
        }
        this.db.persist();
        return this.returning ? this.finish(out, null) : { data: null, error: null, count: null };
      }
      case "update": {
        const targets = rows.filter((r) => this.matches(r));
        for (const row of targets) {
          const next = { ...row, ...this.clone(this.patch), updated_at: this.patch.updated_at ?? now };
          const err = this.checkUnique(rows, next, row);
          if (err) return { data: null, error: err, count: null };
        }
        for (const row of targets) Object.assign(row, this.clone(this.patch), { updated_at: this.patch.updated_at ?? now });
        this.db.persist();
        return this.returning ? this.finish(targets, null) : { data: null, error: null, count: targets.length };
      }
      case "delete": {
        const keep = rows.filter((r) => !this.matches(r));
        const removed = rows.filter((r) => this.matches(r));
        rows.length = 0;
        rows.push(...keep);
        this.db.persist();
        return this.returning ? this.finish(removed, null) : { data: null, error: null, count: removed.length };
      }
    }
  }
}
