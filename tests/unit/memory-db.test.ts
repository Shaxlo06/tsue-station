import { describe, expect, it } from "vitest";
import { MemoryDb, type Tables } from "@/lib/db/memory";

function db(tables: Tables = {}) {
  return new MemoryDb({ load: () => tables, save: () => undefined, unique: { users: [["email"]] } });
}

describe("MemoryDb (demo query builder)", () => {
  it("inserts with generated ids and timestamps, then filters", async () => {
    const d = db();
    const { data } = await d.from("users").insert({ email: "a@x.uz", age: 20 }).select("*").single();
    expect((data as { id: string }).id).toMatch(/[0-9a-f-]{36}/);
    await d.from("users").insert([{ email: "b@x.uz", age: 30 }, { email: "c@x.uz", age: 40 }]);
    const { data: rows, count } = await d.from("users").select("*", { count: "exact" }).gte("age", 30).order("age", { ascending: false });
    expect(count).toBe(2);
    expect((rows as { email: string }[]).map((r) => r.email)).toEqual(["c@x.uz", "b@x.uz"]);
  });

  it("enforces unique constraints with Postgres error code 23505", async () => {
    const d = db();
    await d.from("users").insert({ email: "a@x.uz" });
    const res = await d.from("users").insert({ email: "a@x.uz" });
    expect(res.error?.code).toBe("23505");
  });

  it("supports or/ilike/in/is and range pagination", async () => {
    const d = db({ users: [{ id: "1", name: "Ali", city: null }, { id: "2", name: "Vali", city: "Toshkent" }, { id: "3", name: "Gani", city: "Buxoro" }] });
    const or = await d.from("users").select("*").or("name.ilike.%ali%,city.eq.Buxoro");
    expect((or.data as unknown[]).length).toBe(3);
    const inQ = await d.from("users").select("id").in("id", ["1", "3"]);
    expect((inQ.data as unknown[]).length).toBe(2);
    const isNull = await d.from("users").select("id").is("city", null);
    expect(isNull.data).toEqual([{ id: "1" }]);
    const page = await d.from("users").select("id").order("id", { ascending: true }).range(1, 1);
    expect(page.data).toEqual([{ id: "2" }]);
  });

  it("updates and deletes only matching rows", async () => {
    const tables: Tables = { t: [{ id: "1", v: 1 }, { id: "2", v: 2 }] };
    const d = db(tables);
    await d.from("t").update({ v: 10 }).eq("id", "1");
    await d.from("t").delete().eq("id", "2");
    expect(tables.t).toHaveLength(1);
    expect(tables.t[0].v).toBe(10);
  });

  it("refuses writes when read-only (unconfigured production)", async () => {
    const d = new MemoryDb({ load: () => ({}), save: () => undefined, readOnly: true });
    const res = await d.from("x").insert({ a: 1 });
    expect(res.error).not.toBeNull();
  });
});
