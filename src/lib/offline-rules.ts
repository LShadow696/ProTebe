export const OFFLINE_MUTATION_NETWORK_MODE = "always" as const;

export function isRetryableWriteError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (error instanceof TypeError) return true;
  if (!error || typeof error !== "object") return false;
  const value = error as { status?: number; code?: string; message?: string };
  if (value.status === 429 || (value.status !== undefined && value.status >= 500)) return true;
  if (["08000", "08003", "08006", "57P01", "53300", "53400"].includes(value.code ?? "")) return true;
  return /failed to fetch|network|timeout|temporarily unavailable|connection/i.test(value.message ?? "");
}

export interface OrderedOperation {
  id: string;
  createdAt: number;
}

export function orderedOperations<T extends OrderedOperation>(operations: T[]): T[] {
  return [...operations].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

export function offlineRow(table: string, row: Record<string, unknown>, id: string, now: string) {
  const base = { id, created_at: now, ...row };
  if (table === "promises") return { status: "open", claimed_at: null, done_at: null, note: null, ...base };
  if (table === "plans") return { done: false, reminded_day_at: null, reminded_at: null, started_notified_at: null, ...base };
  if (table === "wishes") return { done: false, done_at: null, ...base };
  if (table === "partner_tasks") return { status: "offered", note: null, due_date: null, responded_at: null, done_at: null, ...base };
  return base;
}
