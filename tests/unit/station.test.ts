import { beforeEach, describe, expect, it } from "vitest";
import { __setDemoTables } from "@/lib/db";
import type { Tables } from "@/lib/db/memory";
import { getResource } from "@/lib/admin/resources";
import { isHttpUrl, listResource, moveStartup, saveResource, setStartupFlags, sniffImage } from "@/lib/services/cms";
import { averageScore, registrationState } from "@/lib/services/competitions";
import { getProjectBySlug, listFeaturedProjects, listProjects } from "@/lib/services/content";
import type { SessionUser } from "@/lib/types";
import type { Role } from "@/lib/constants";

process.env.DEMO_PERSIST = "false";
const user = (role: Role) => ({ id: `u-${role}`, email: `${role}@test.uz`, profile: {}, roles: [role] }) as unknown as SessionUser;
const startups = getResource("startups")!;
let tables: Tables;

const form = (values: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ name: "Alpha", stage: "mvp", publication: "draft", ...values })) f.set(k, v);
  return f;
};
const create = async (values: Record<string, string> = {}) => {
  const res = await saveResource(user("admin"), startups, null, form(values));
  if (!res.ok) throw new Error(JSON.stringify(res.errors));
  return res.id;
};

beforeEach(() => {
  tables = { projects: [], audit_logs: [] };
  __setDemoTables(tables);
});

describe("startup management", () => {
  it("keeps drafts private and shows a startup as soon as it is published", async () => {
    const id = await create({ "short_description.uz": "Qisqa", website: "https://alpha.uz" });
    expect((await listProjects()).total).toBe(0);
    expect(await getProjectBySlug("alpha")).toBeNull();
    await setStartupFlags(user("admin"), id, "publish");
    expect((await listProjects()).items.map((p) => [p.name, p.tagline, p.website])).toEqual([["Alpha", "Qisqa", "https://alpha.uz"]]);
    expect(await listFeaturedProjects()).toHaveLength(0);
    await setStartupFlags(user("admin"), id, "feature");
    expect(await listFeaturedProjects()).toHaveLength(1);
    await setStartupFlags(user("admin"), id, "unpublish");
    expect((await listProjects()).total).toBe(0);
    expect(await listFeaturedProjects()).toHaveLength(0);
  });

  it("rejects unsafe links and foreign image hosts with field errors", async () => {
    const res = await saveResource(user("admin"), startups, null, form({ demo_url: "javascript:alert(1)", github_url: "ftp://x.uz", logo_url: "https://evil.example/x.png" }));
    expect(res).toEqual({ ok: false, errors: { demo_url: "validation.url", github_url: "validation.url", logo_url: "validation.imageHost" } });
    expect(tables.projects).toHaveLength(0);
  });

  it("reorders cards and applies the order publicly", async () => {
    const ids = [];
    for (const [i, name] of ["Alpha", "Beta", "Gamma"].entries()) ids.push(await create({ name, publication: "published", display_order: String(i + 1) }));
    await moveStartup(user("admin"), ids[2], -1);
    expect((await listProjects()).items.map((p) => p.name)).toEqual(["Alpha", "Gamma", "Beta"]);
  });

  it("filters the admin list by publication state", async () => {
    await create({ name: "Alpha", publication: "published" });
    await create({ name: "Beta", publication: "archived" });
    await create({ name: "Gamma" });
    for (const [status, name] of [["published", "Alpha"], ["archived", "Beta"], ["draft", "Gamma"]]) {
      expect((await listResource(user("admin"), startups, { status })).rows.map((r) => r.name)).toEqual([name]);
    }
  });

  it("denies every write to users without the publish permission", async () => {
    const id = await create();
    for (const role of ["applicant", "mentor", "partner_representative", "expert"] as Role[]) {
      await expect(saveResource(user(role), startups, null, form({}))).rejects.toThrow();
      await expect(setStartupFlags(user(role), id, "publish")).rejects.toThrow();
      await expect(moveStartup(user(role), id, 1)).rejects.toThrow();
    }
    expect(tables.projects).toHaveLength(1);
  });
});

describe("validation helpers", () => {
  it("accepts only http(s) URLs", () => {
    expect(["https://a.uz", "http://a.uz/x?y=1"].every(isHttpUrl)).toBe(true);
    expect(["javascript:alert(1)", "data:text/html,x", "//a.uz", "https://u:p@a.uz", "https://a b.uz", "a.uz"].some(isHttpUrl)).toBe(false);
  });

  it("identifies images by signature, not by name", () => {
    expect(sniffImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]))?.ext).toBe("png");
    expect(sniffImage(Buffer.from("<svg onload=alert(1)></svg>"))).toBeNull();
  });
});

describe("competitions", () => {
  it("opens registration only between the configured dates", () => {
    const c = { registration_starts_at: "2027-02-01", registration_deadline: "2027-03-01" };
    expect(registrationState({ registration_starts_at: null, registration_deadline: null })).toBe("upcoming");
    expect(registrationState(c, "2027-01-31")).toBe("upcoming");
    expect(registrationState(c, "2027-03-01")).toBe("open");
    expect(registrationState(c, "2027-03-02")).toBe("closed");
  });

  it("averages juror totals", () => {
    const s = (jury_id: string, points: number, application_id = "a") => ({ application_id, jury_id, points });
    expect(averageScore("a", [s("j1", 8), s("j1", 7), s("j2", 10), s("j2", 9), s("j1", 1, "b")])).toBe(17);
    expect(averageScore("a", [])).toBeNull();
  });
});
