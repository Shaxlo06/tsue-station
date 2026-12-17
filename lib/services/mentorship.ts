import "server-only";
import { z } from "zod";
import { adminDb, must } from "@/lib/db";
import { ServiceError } from "./errors";
import type { Mentor, MentorAssignment, MentorshipMessage, MentorshipSession, MentorshipTask, Project, SessionUser } from "@/lib/types";
import { can } from "@/lib/auth/permissions";

type Access = { assignment: MentorAssignment; isMentor: boolean; isOwner: boolean; isStaff: boolean };

async function accessAssignment(user: SessionUser, assignmentId: string): Promise<Access> {
  const db = adminDb();
  const { data } = await db.from("mentor_assignments").select("*").eq("id", assignmentId).maybeSingle();
  if (!data) throw new ServiceError("validation.forbidden", 404);
  const assignment = data as MentorAssignment;
  const [{ data: mentor }, { data: project }] = await Promise.all([
    db.from("mentors").select("id,profile_id").eq("id", assignment.mentor_id).maybeSingle(),
    db.from("projects").select("id,owner_id").eq("id", assignment.project_id).maybeSingle(),
  ]);
  const isMentor = (mentor as Mentor | null)?.profile_id === user.id;
  const isOwner = (project as Project | null)?.owner_id === user.id;
  const isStaff = can(user.roles, "mentorship.manage");
  if (!isMentor && !isOwner && !isStaff) throw new ServiceError("validation.forbidden", 403);
  return { assignment, isMentor, isOwner, isStaff };
}

/** All assignments visible to the user (as project owner and/or as mentor). */
export async function listMyMentorship(user: SessionUser) {
  const db = adminDb();
  const { data: ownProjects } = await db.from("projects").select("id,name,slug,stage,owner_id").eq("owner_id", user.id);
  const { data: myMentor } = await db.from("mentors").select("id,full_name,profile_id").eq("profile_id", user.id).maybeSingle();
  const projectIds = ((ownProjects ?? []) as Project[]).map((p) => p.id);
  const lists = await Promise.all([
    projectIds.length ? db.from("mentor_assignments").select("*").in("project_id", projectIds) : Promise.resolve({ data: [] }),
    myMentor ? db.from("mentor_assignments").select("*").eq("mentor_id", (myMentor as Mentor).id) : Promise.resolve({ data: [] }),
  ]);
  const assignments = [...((lists[0].data ?? []) as MentorAssignment[]), ...((lists[1].data ?? []) as MentorAssignment[])].filter((a, i, arr) => arr.findIndex((b) => b.id === a.id) === i);
  if (!assignments.length) return [];
  const ids = assignments.map((a) => a.id);
  const [{ data: sessions }, { data: tasks }, { data: messages }, { data: mentors }, { data: projects }] = await Promise.all([
    db.from("mentorship_sessions").select("*").in("assignment_id", ids).order("scheduled_at", { ascending: true }),
    db.from("mentorship_tasks").select("*").in("assignment_id", ids).order("created_at", { ascending: true }),
    db.from("mentorship_messages").select("*").in("assignment_id", ids).order("created_at", { ascending: true }),
    db.from("mentors").select("id,full_name,position,organization,profile_id").in("id", assignments.map((a) => a.mentor_id)),
    db.from("projects").select("id,name,slug,stage,owner_id").in("id", assignments.map((a) => a.project_id)),
  ]);
  const { data: authors } = await db.from("profiles").select("id,full_name").in("id", [...new Set(((messages ?? []) as MentorshipMessage[]).map((m) => m.author_id))]);
  const authorName = Object.fromEntries(((authors ?? []) as { id: string; full_name: string }[]).map((a) => [a.id, a.full_name]));
  return assignments.map((a) => ({
    ...a,
    mentor: ((mentors ?? []) as Mentor[]).find((m) => m.id === a.mentor_id),
    project: ((projects ?? []) as Project[]).find((p) => p.id === a.project_id),
    isMentor: (myMentor as Mentor | null)?.id === a.mentor_id,
    sessions: ((sessions ?? []) as MentorshipSession[]).filter((s) => s.assignment_id === a.id),
    tasks: ((tasks ?? []) as MentorshipTask[]).filter((t) => t.assignment_id === a.id),
    messages: ((messages ?? []) as MentorshipMessage[]).filter((m) => m.assignment_id === a.id).map((m) => ({ ...m, author: authorName[m.author_id] ?? "" })),
  }));
}

const sessionSchema = z.object({ scheduled_at: z.string().min(10), topic: z.string().trim().min(2).max(300), duration_min: z.number().int().min(10).max(600).optional() });
export async function addSession(user: SessionUser, assignmentId: string, raw: z.input<typeof sessionSchema>) {
  const access = await accessAssignment(user, assignmentId);
  if (!access.isMentor && !access.isStaff) throw new ServiceError("validation.forbidden", 403);
  const input = sessionSchema.parse(raw);
  const when = new Date(input.scheduled_at);
  if (Number.isNaN(when.getTime())) throw new ServiceError("validation.invalid");
  must(await adminDb().from("mentorship_sessions").insert({ assignment_id: assignmentId, scheduled_at: when.toISOString(), duration_min: input.duration_min ?? 60, topic: input.topic, notes: null, status: "planned", created_by: user.id }), "session");
}

export async function updateSession(user: SessionUser, sessionId: string, patch: { status?: "planned" | "completed" | "cancelled"; notes?: string }) {
  const { data } = await adminDb().from("mentorship_sessions").select("*").eq("id", sessionId).maybeSingle();
  if (!data) throw new ServiceError("validation.invalid", 404);
  const access = await accessAssignment(user, (data as MentorshipSession).assignment_id);
  if (!access.isMentor && !access.isStaff) throw new ServiceError("validation.forbidden", 403);
  const clean = z.object({ status: z.enum(["planned", "completed", "cancelled"]).optional(), notes: z.string().max(5000).optional() }).parse(patch);
  must(await adminDb().from("mentorship_sessions").update(clean).eq("id", sessionId), "session update");
}

const taskSchema = z.object({ title: z.string().trim().min(2).max(300), description: z.string().max(3000).optional(), due_date: z.string().optional() });
export async function addTask(user: SessionUser, assignmentId: string, raw: z.input<typeof taskSchema>) {
  const access = await accessAssignment(user, assignmentId);
  if (!access.isMentor && !access.isStaff) throw new ServiceError("validation.forbidden", 403);
  const input = taskSchema.parse(raw);
  must(await adminDb().from("mentorship_tasks").insert({ assignment_id: assignmentId, title: input.title, description: input.description ?? null, due_date: input.due_date || null, status: "open", created_by: user.id }), "task");
}

/** Mentor, staff or the project owner can mark tasks done. */
export async function setTaskStatus(user: SessionUser, taskId: string, status: "open" | "done") {
  const { data } = await adminDb().from("mentorship_tasks").select("*").eq("id", taskId).maybeSingle();
  if (!data) throw new ServiceError("validation.invalid", 404);
  await accessAssignment(user, (data as MentorshipTask).assignment_id);
  must(await adminDb().from("mentorship_tasks").update({ status }).eq("id", taskId), "task status");
}

export async function postMessage(user: SessionUser, assignmentId: string, body: string) {
  await accessAssignment(user, assignmentId);
  const text = z.string().trim().min(1).max(4000).parse(body);
  must(await adminDb().from("mentorship_messages").insert({ assignment_id: assignmentId, author_id: user.id, body: text }), "message");
}
