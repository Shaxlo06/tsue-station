import Link from "next/link";
import { PageTitle } from "@/components/app/app-shell";
import { Badge, Card } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/session";
import { adminDb } from "@/lib/db";
import { getT } from "@/lib/i18n/messages";
import { localePath } from "@/lib/i18n/config";
import { formatDate } from "@/lib/utils";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";
import type { Mentor, MentorAssignment, MentorshipSession, MentorshipTask, Project } from "@/lib/types";

export default async function AdminMentorship({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  await requirePagePermission(locale, "mentorship.manage");
  const db = adminDb();
  const [{ data: as }, { data: mentors }, { data: projects }, { data: sessions }, { data: tasks }] = await Promise.all([
    db.from("mentor_assignments").select("*").order("created_at", { ascending: false }),
    db.from("mentors").select("id,full_name"),
    db.from("projects").select("id,name,application_id"),
    db.from("mentorship_sessions").select("id,assignment_id,status"),
    db.from("mentorship_tasks").select("id,assignment_id,status"),
  ]);
  const assignments = (as ?? []) as MentorAssignment[];
  const m = Object.fromEntries(((mentors ?? []) as Mentor[]).map((x) => [x.id, x.full_name]));
  const p = Object.fromEntries(((projects ?? []) as Project[]).map((x) => [x.id, x]));
  const s = (sessions ?? []) as MentorshipSession[];
  const tk = (tasks ?? []) as MentorshipTask[];
  return (
    <>
      <PageTitle title={t("admin.menu.mentorship")} text={t("admin.mentorshipText")} actions={<Link href={localePath(locale, "/admin/r/mentors")} className={buttonVariants({ variant: "outline" })}>{t("admin.menu.mentors")}</Link>} />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted"><tr><th className="px-4 py-3 font-medium">{t("admin.project")}</th><th className="px-4 py-3 font-medium">{t("roles.mentor")}</th><th className="px-4 py-3 font-medium">{t("dashboard.mentorSessions")}</th><th className="px-4 py-3 font-medium">{t("dashboard.mentorTasks")}</th><th className="px-4 py-3 font-medium">{t("common.status")}</th><th className="px-4 py-3 font-medium">{t("common.date")}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {assignments.map((a) => {
              const proj = p[a.project_id];
              const ss = s.filter((x) => x.assignment_id === a.id);
              const ts = tk.filter((x) => x.assignment_id === a.id);
              return (
                <tr key={a.id}>
                  <td className="px-4 py-3">{proj?.application_id ? <Link className="text-brand hover:underline" href={localePath(locale, `/admin/applications/${proj.application_id}`)}>{proj.name}</Link> : proj?.name}</td>
                  <td className="px-4 py-3">{m[a.mentor_id]}</td>
                  <td className="px-4 py-3 font-mono">{ss.filter((x) => x.status === "completed").length}/{ss.length}</td>
                  <td className="px-4 py-3 font-mono">{ts.filter((x) => x.status === "done").length}/{ts.length}</td>
                  <td className="px-4 py-3"><Badge tone={a.status === "active" ? "green" : "neutral"}>{a.status}</Badge></td>
                  <td className="px-4 py-3 text-muted">{formatDate(a.created_at, locale)}</td>
                </tr>
              );
            })}
            {!assignments.length ? <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">{t("dashboard.noMentorship")}</td></tr> : null}
          </tbody>
        </table>
      </Card>
    </>
  );
}
