import { PageTitle } from "@/components/app/app-shell";
import { MentorshipPanel } from "@/components/app/mentorship-panel";
import { EmptyState } from "@/components/ui/misc";
import { requirePageSession } from "@/lib/auth/session";
import { listMyMentorship } from "@/lib/services/mentorship";
import { can } from "@/lib/auth/permissions";
import { getT } from "@/lib/i18n/messages";
import { resolveLocale, type PageProps } from "@/lib/i18n/server";
import { formatDate, formatDateTime } from "@/lib/utils";

export default async function MentorshipPage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const t = getT(locale);
  const session = await requirePageSession(locale);
  const items = await listMyMentorship(session);
  const staff = can(session.roles, "mentorship.manage");
  return (
    <>
      <PageTitle title={t("dashboard.mentorship")} text={t("dashboard.mentorshipText")} />
      {items.length ? (
        <div className="space-y-6">
          {items.map((a) => (
            <MentorshipPanel
              key={a.id}
              a={{
                id: a.id,
                isMentor: a.isMentor,
                canManage: a.isMentor || staff,
                mentorName: a.mentor?.full_name ?? "",
                projectName: a.project?.name ?? "",
                sessions: a.sessions.map((x) => ({ id: x.id, when: formatDateTime(x.scheduled_at, locale), topic: x.topic, status: x.status, notes: x.notes })),
                tasks: a.tasks.map((x) => ({ id: x.id, title: x.title, due: x.due_date ? formatDate(x.due_date, locale) : null, status: x.status })),
                messages: a.messages.map((m) => ({ id: m.id, author: m.author, body: m.body, when: formatDateTime(m.created_at, locale), mine: m.author_id === session.id })),
              }}
            />
          ))}
        </div>
      ) : <EmptyState title={t("dashboard.noMentorship")} />}
    </>
  );
}
