"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Badge, Card } from "@/components/ui/misc";
import { Input, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { addSessionAction, addTaskAction, postMessageAction, setTaskStatusAction, updateSessionAction } from "@/app/actions/dashboard";
import type { ActionResult } from "@/lib/actions";

type Assignment = {
  id: string;
  isMentor: boolean;
  canManage: boolean;
  mentorName: string;
  projectName: string;
  sessions: { id: string; when: string; topic: string; status: "planned" | "completed" | "cancelled"; notes: string | null }[];
  tasks: { id: string; title: string; due: string | null; status: "open" | "done" }[];
  messages: { id: string; author: string; body: string; when: string; mine: boolean }[];
};

export function MentorshipPanel({ a }: { a: Assignment }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const run = (fn: () => Promise<ActionResult<unknown>>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return void toast.error(t(r.error));
      after?.();
      router.refresh();
    });

  return (
    <Card className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">{a.projectName}</h2>
          <p className="text-sm text-muted">{t("dashboard.mentorLabel")}: {a.mentorName}</p>
        </div>
        {a.isMentor ? <Badge tone="lavender">{t("roles.mentor")}</Badge> : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t("dashboard.mentorSessions")}</h3>
          <ul className="space-y-2">
            {a.sessions.map((s) => (
              <li key={s.id} className="rounded-lg border border-line p-3 text-sm">
                <p className="font-medium">{s.topic}</p>
                <p className="text-xs text-muted">{s.when}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge tone={s.status === "completed" ? "green" : s.status === "cancelled" ? "neutral" : "blue"}>{t(`dashboard.session_${s.status}`)}</Badge>
                  {a.canManage && s.status === "planned" ? (
                    <>
                      <button type="button" className="text-xs text-brand underline" disabled={pending} onClick={() => run(() => updateSessionAction(s.id, { status: "completed" }))}>{t("dashboard.markDone")}</button>
                      <button type="button" className="text-xs text-muted underline" disabled={pending} onClick={() => run(() => updateSessionAction(s.id, { status: "cancelled" }))}>{t("common.cancel")}</button>
                    </>
                  ) : null}
                </div>
                {s.notes ? <p className="mt-2 text-xs">{s.notes}</p> : null}
              </li>
            ))}
            {!a.sessions.length ? <li className="text-sm text-muted">—</li> : null}
          </ul>
          {a.canManage ? (
            <form
              className="mt-3 space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const form = e.currentTarget;
                const when = String(f.get("when") ?? "");
                run(() => addSessionAction(a.id, { scheduled_at: when ? new Date(when).toISOString() : "", topic: String(f.get("topic") ?? "") }), () => form.reset());
              }}
            >
              <label className="sr-only" htmlFor={`topic-${a.id}`}>{t("dashboard.topic")}</label>
              <Input id={`topic-${a.id}`} name="topic" placeholder={t("dashboard.topic")} required minLength={2} />
              <label className="sr-only" htmlFor={`when-${a.id}`}>{t("dashboard.scheduledAt")}</label>
              <Input id={`when-${a.id}`} name="when" type="datetime-local" required />
              <Button type="submit" size="sm" variant="outline" disabled={pending}>{t("dashboard.addSession")}</Button>
            </form>
          ) : null}
        </section>
        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t("dashboard.mentorTasks")}</h3>
          <ul className="space-y-2">
            {a.tasks.map((task) => (
              <li key={task.id} className="flex items-start gap-2 text-sm">
                <button type="button" disabled={pending} onClick={() => run(() => setTaskStatusAction(task.id, task.status === "done" ? "open" : "done"))} aria-label={t(`dashboard.task_${task.status === "done" ? "open" : "done"}`)} className="mt-0.5 text-brand">
                  {task.status === "done" ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <Circle className="h-4 w-4" aria-hidden />}
                </button>
                <span className={task.status === "done" ? "text-muted line-through" : ""}>{task.title}{task.due ? <span className="ml-1 text-xs text-muted">· {task.due}</span> : null}</span>
              </li>
            ))}
            {!a.tasks.length ? <li className="text-sm text-muted">—</li> : null}
          </ul>
          {a.canManage ? (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const title = String(new FormData(form).get("title") ?? "");
                run(() => addTaskAction(a.id, { title }), () => form.reset());
              }}
            >
              <label className="sr-only" htmlFor={`task-${a.id}`}>{t("dashboard.addTask")}</label>
              <Input id={`task-${a.id}`} name="title" placeholder={t("dashboard.addTask")} required minLength={2} />
              <Button type="submit" size="sm" variant="outline" disabled={pending}>+</Button>
            </form>
          ) : null}
        </section>
        <section className="flex flex-col">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{t("dashboard.messages")}</h3>
          <ul className="max-h-72 flex-1 space-y-2 overflow-y-auto">
            {a.messages.map((m) => (
              <li key={m.id} className={`rounded-lg p-3 text-sm ${m.mine ? "ml-6 bg-soft-green" : "mr-6 bg-off-white"}`}>
                <p className="text-xs font-medium text-muted">{m.author} · {m.when}</p>
                <p className="mt-1 whitespace-pre-line">{m.body}</p>
              </li>
            ))}
            {!a.messages.length ? <li className="text-sm text-muted">—</li> : null}
          </ul>
          <form
            className="mt-3 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => postMessageAction(a.id, msg), () => setMsg(""));
            }}
          >
            <label className="sr-only" htmlFor={`msg-${a.id}`}>{t("dashboard.messages")}</label>
            <Textarea id={`msg-${a.id}`} rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={4000} />
            <Button type="submit" size="sm" disabled={pending || !msg.trim()}>{t("common.send")}</Button>
          </form>
        </section>
      </div>
    </Card>
  );
}
