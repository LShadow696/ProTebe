export type Partner = "frantisek" | "michaela";
export type Visibility = "shared" | "later" | "private";

export interface VisibleItem {
  author: string;
  visibility?: string | null;
  reveal_at?: string | null;
}

/** Whether `me` may see an item: authors always see their own; partners see shared items and revealed "later" items. */
export function isVisibleTo(item: VisibleItem, me: Partner, now: number = Date.now()): boolean {
  if (item.author === me) return true;
  const v = item.visibility ?? "shared";
  if (v === "private") return false;
  if (v === "later") return !!item.reveal_at && new Date(item.reveal_at).getTime() <= now;
  return true;
}

/** Only the author may edit or delete an item. */
export function canEdit(item: { author: string }, me: Partner): boolean {
  return item.author === me;
}

export const NOTIFY_CATEGORIES = [
  { id: "messages", label: "Vzkazy" },
  { id: "moments", label: "Fotky" },
  { id: "kisses", label: "Pusinky a srdíčko" },
  { id: "wishes", label: "Přání a sliby" },
  { id: "plans", label: "Plány" },
  { id: "dice", label: "Kostky" },
  { id: "daily", label: "Nálada a otázka dne" },
] as const;
export type NotifyCategory = (typeof NOTIFY_CATEGORIES)[number]["id"];

/** Maps a push tag to the category the recipient can switch off. */
export function categoryFromTag(tag: string | undefined | null): NotifyCategory | null {
  const t = (tag ?? "").toLowerCase();
  if (!t) return null;
  if (t.startsWith("message") || t.startsWith("chat")) return "messages";
  if (t.startsWith("moment") || t.startsWith("photo")) return "moments";
  if (t.startsWith("kiss") || t.startsWith("heart") || t.startsWith("thinking")) return "kisses";
  if (t.startsWith("wish") || t.startsWith("promise") || t.startsWith("goal") || t.startsWith("task")) return "wishes";
  if (t.startsWith("plan") || t.startsWith("event")) return "plans";
  if (t.startsWith("dice")) return "dice";
  if (t.startsWith("mood") || t.startsWith("daily") || t.startsWith("question")) return "daily";
  return null;
}

/** Notifications are on unless the recipient explicitly switched the category off. */
export function shouldNotify(prefs: Array<{ category: string; enabled: boolean }>, category: NotifyCategory | null): boolean {
  if (!category) return true;
  const row = prefs.find((p) => p.category === category);
  return row ? row.enabled : true;
}

/** Short-lived signals disappear quickly; conversations and plans remain available longer. */
export function pushTtlSeconds(tag: string | undefined | null): number {
  const category = categoryFromTag(tag);
  if (category === "kisses") return 5 * 60;
  if (category === "plans") return 3 * 60 * 60;
  if (category === "messages" || category === "moments" || category === "dice" || category === "wishes" || category === "daily") return 6 * 60 * 60;
  return 60 * 60;
}

/** Generic lock-screen copy: private titles and body text never leave the server for discreet devices. */
export function discreetPushContent() {
  return { title: "Pro Tebe 💗", body: "Nové upozornění jen pro vás dva" };
}

export function isPushExpired(expiresAt: string | undefined | null, now: number = Date.now()): boolean {
  if (!expiresAt) return false;
  const expiry = new Date(expiresAt).getTime();
  return Number.isFinite(expiry) && expiry <= now;
}

/** The plan the live card shows: running (started < 6h ago, not done) or starting today. */
export function livePlan<T extends { starts_at: string; done: boolean }>(plans: T[], now: number = Date.now()): T | null {
  const today = new Date(now).toDateString();
  const candidates = plans
    .filter((p) => !p.done)
    .filter((p) => {
      const s = new Date(p.starts_at).getTime();
      return (s <= now && now - s < 6 * 3600_000) || (s > now && new Date(s).toDateString() === today);
    })
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  return candidates[0] ?? null;
}

/** Which reminder a plan is due for right now, if any. */
export function dueReminder(
  plan: { starts_at: string; done: boolean; reminded_day_at: string | null; reminded_at: string | null; started_notified_at: string | null },
  now: number = Date.now(),
): "day" | "hour" | "start" | null {
  if (plan.done) return null;
  const s = new Date(plan.starts_at).getTime();
  if (now >= s) return !plan.started_notified_at && now - s < 3 * 3600_000 ? "start" : null;
  if (s - now <= 3600_000) return plan.reminded_at ? null : "hour";
  if (s - now <= 24 * 3600_000) return plan.reminded_day_at ? null : "day";
  return null;
}

/** New progress for a shared goal: stays between 0 and target; done exactly when target is reached. */
export function stepGoal(goal: { progress: number; target: number }, delta: number, now: string = new Date().toISOString()) {
  const progress = Math.min(goal.target, Math.max(0, goal.progress + delta));
  return { progress, done_at: progress >= goal.target ? now : null };
}

export type GoalAction = "report" | "confirm" | "decline" | "withdraw";

/**
 * What a partner may do with the next step of a shared goal. A reported step counts only
 * once the other partner confirms it; nobody can confirm their own.
 */
export function goalActions(goal: { progress: number; target: number; pending_by?: Partner | null }, me: Partner): GoalAction[] {
  if (!goal.pending_by) return goal.progress < goal.target ? ["report"] : [];
  return goal.pending_by === me ? ["withdraw"] : ["confirm", "decline"];
}

/** The change requested for an allowed action; the database decides the stored result. */
export function goalPatch(goal: { progress: number; target: number; pending_by?: Partner | null }, me: Partner, action: GoalAction, now: string = new Date().toISOString()) {
  if (!goalActions(goal, me).includes(action)) return null;
  if (action === "report") return { pending_by: me };
  if (action === "confirm") return { ...stepGoal(goal, 1, now), pending_by: null };
  return { pending_by: null };
}

/**
 * A notification may only open a page inside this app. Anything else
 * (another site, a scheme, a protocol-relative address) falls back to Home.
 */
export function safeNotificationPath(url: string | undefined | null): string {
  const value = (url ?? "").trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  for (let i = 0; i < value.length; i += 1) {
    if (value.charCodeAt(i) < 32 || value.charCodeAt(i) === 127) return "/";
  }
  try {
    const parsed = new URL(value, "https://app.invalid");
    if (parsed.origin !== "https://app.invalid") return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`.slice(0, 200);
  } catch {
    return "/";
  }
}
