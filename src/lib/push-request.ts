import { z } from "zod";
import { isVisibleTo, type Partner } from "./together-rules";

const partner = z.enum(["frantisek", "michaela"]);
export const pushTable = z.enum(["messages", "moments", "kisses", "wishes", "promises", "plans", "goals", "partner_tasks", "moods", "daily_answers"]);
export const pushRequestSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("record"), actor: partner, table: pushTable, id: z.string().uuid().optional(), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).strict().refine((v) => v.table === "moods" || (v.table === "daily_answers" ? !!v.day : !!v.id)),
  z.object({ kind: z.literal("thinking"), actor: partner }).strict(),
  z.object({ kind: z.literal("dice"), actor: partner, mode: z.enum(["touch", "position", "custom"]), who: partner, values: z.array(z.string().max(10000)).min(1).max(100) }).strict(),
]);
export type PushRequest = z.infer<typeof pushRequestSchema>;

export function subscriptionMatchesMember(subscription: { user_id: string; partner: string }, members: Array<{ user_id: string; partner: string | null }>) {
  return members.some((member) => member.user_id === subscription.user_id && (member.partner === null || member.partner === subscription.partner));
}

export const noticeRowSchema = z.object({
  author: partner.optional(), partner: partner.optional(), visibility: z.string().nullable().optional(), reveal_at: z.string().nullable().optional(),
  body: z.string().nullable().optional(), title: z.string().optional(), starts_at: z.string().optional(),
  kind: z.string().optional(), status: z.string().optional(), done_at: z.string().nullable().optional(), pending_by: partner.nullable().optional(), mood: z.string().optional(),
}).passthrough();

export function recordPushContent(table: z.infer<typeof pushTable>, row: z.infer<typeof noticeRowSchema>, actor: Partner, name: string) {
  const recipient: Partner = actor === "frantisek" ? "michaela" : "frantisek";
  const author = row.author ?? row.partner;
  const sharedChange = (table === "promises" && row.status === "claimed" && author === recipient) || (table === "goals" && (!!row.done_at || row.pending_by === actor))
    || (table === "partner_tasks" && author === recipient && row.status !== "offered");
  if (!author || (author !== actor && !sharedChange) || !isVisibleTo({ author, visibility: row.visibility ?? "shared", reveal_at: row.reveal_at ?? null }, recipient)) {
    throw new Error("Upozornění není dostupné pro příjemce.");
  }
  const content = {
    messages: { title: `Vzkaz od ${name} 💬`, body: row.body || "📷 Poslal(a) ti fotku ve vzkazech", tag: "chat" },
    moments: { title: `Nová fotka od ${name} 📸`, body: "Přidal(a) nový moment do společných fotek", tag: "moment" },
    kisses: { title: `${name} na tebe myslí 💋`, body: row.kind === "hug" ? "Posílám ti objetí" : row.kind === "poke" ? "Šťouchám do tebe" : row.kind === "think" ? "Otevři appku a podrž srdíčko taky" : "Posílám ti pusinku", tag: "kiss" },
    wishes: { title: `Nové přání od ${name} ✨`, body: row.title ?? "Nové společné přání", tag: "wish" },
    promises: { title: row.status === "done" ? "✅ Slib splněn" : row.status === "claimed" ? `🎁 ${name} uplatňuje slib` : `🎁 ${name} ti něco slíbil/a`, body: row.title ?? "Společný slib", tag: "promise" },
    plans: { title: `📅 Nový plán: ${row.title ?? "Společná chvíle"}`, body: row.starts_at ? new Date(row.starts_at).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" }) : "Otevři naše plány", tag: "plan" },
    goals: { title: row.done_at ? "🎉 Cíl splněn!" : row.pending_by === actor ? `🎯 ${name} hlásí krok k cíli – potvrď ho` : `🎯 ${name} přidal/a společný cíl`, body: row.title ?? "Společný cíl", tag: "goal" },
    partner_tasks: { title: row.status === "accepted" ? `✅ ${name} přijal/a úkol` : row.status === "declined" ? `${name} úkol odmítl/a` : row.status === "done" ? `🎉 ${name} splnil/a úkol` : `🗝️ ${name} ti zadal/a úkol`, body: row.title ?? "Partnerský úkol", tag: "task" },
    moods: { title: `${name} aktualizoval/a svou náladu`, body: "Otevři aplikaci a dej vědět, jak se máš ty", tag: "mood" },
    daily_answers: { title: `${name} odpověděl/a na otázku dne 💭`, body: "Otevři otázku dne a přečti si odpověď", tag: "daily-question" },
  }[table];
  return { ...content, title: content.title.slice(0, 80), body: content.body.slice(0, 200) };
}

export function pushRequestForWrite(operation: { table: string; row?: Record<string, unknown>; match?: Record<string, unknown> }, actor: Partner): PushRequest | null {
  const table = pushTable.safeParse(operation.table);
  if (!table.success) return null;
  const id = operation.row?.["id"] ?? operation.match?.["id"];
  const day = operation.row?.["day"];
  const parsed = pushRequestSchema.safeParse({ kind: "record", actor, table: table.data, ...(typeof id === "string" ? { id } : {}), ...(typeof day === "string" ? { day } : {}) });
  return parsed.success ? parsed.data : null;
}