import type { ColorScheme } from "./color-schemes";
import type { Partner } from "./together-rules";

export type TaskStatus = "offered" | "accepted" | "declined" | "done";
export type TaskAction = "accept" | "decline" | "complete";
export type TaskUnlock = "assign" | "receive";

export const TASK_TITLE_MAX = 200;
export const TASK_NOTE_MAX = 1000;

/** The hidden task corner opens only on a phone set to Dominant (assigning) or Submissive (receiving). */
export function taskUnlock(scheme: ColorScheme): TaskUnlock | null {
  if (scheme === "dominant") return "assign";
  if (scheme === "submissive") return "receive";
  return null;
}

/**
 * What a partner may do with a task. Only the partner it was given to responds:
 * accept or decline an offer, then complete it, or still decline after accepting.
 */
export function taskActions(task: { author: string; status: string }, me: Partner): TaskAction[] {
  if (task.author === me) return [];
  if (task.status === "offered") return ["accept", "decline"];
  if (task.status === "accepted") return ["complete", "decline"];
  return [];
}

/** The change requested for an allowed action; the database decides the stored result. */
export function taskPatch(task: { author: string; status: string }, me: Partner, action: TaskAction): { status: TaskStatus } | null {
  if (!taskActions(task, me).includes(action)) return null;
  return { status: action === "accept" ? "accepted" : action === "decline" ? "declined" : "done" };
}

/** A task needs a short title; the note is optional. Returns the cleaned values or null. */
export function cleanTask(title: string, note: string): { title: string; note: string | null } | null {
  const t = title.trim();
  const n = note.trim();
  if (!t || t.length > TASK_TITLE_MAX || n.length > TASK_NOTE_MAX) return null;
  return { title: t, note: n || null };
}

export function taskStatusLabel(status: string): string {
  if (status === "accepted") return "Přijato";
  if (status === "declined") return "Odmítnuto";
  if (status === "done") return "Splněno";
  return "Čeká na odpověď";
}
