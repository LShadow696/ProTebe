import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { noticeRowSchema, recordPushContent, type PushRequest } from "./push-request";
import { verifiedDiceValues } from "./dice-rules";
import { z } from "zod";

export async function resolvePushContent(client: SupabaseClient<Database>, request: PushRequest) {
  const { data: settings, error: settingsError } = await client.from("couple_settings").select("partner_a,partner_b").limit(1).maybeSingle();
  if (settingsError) throw new Error("Upozornění se nepodařilo ověřit.");
  const profileName = (profile: unknown, fallback: string) => {
    const parsed = z.object({ name: z.string() }).safeParse(profile);
    return parsed.success ? parsed.data.name.slice(0, 80) : fallback;
  };
  const profiles = { frantisek: { name: profileName(settings?.partner_a, "Partner") }, michaela: { name: profileName(settings?.partner_b, "Partnerka") } };
  const name = profiles[request.actor].name;
  if (request.kind === "thinking") return { title: `${name} na tebe právě myslí ❤️`, body: "Otevři appku a podrž srdíčko taky", tag: "kiss", notificationId: `thinking-${request.actor}` };
  if (request.kind === "dice") {
    const { data, error } = await client.from("dice_lists").select("key,items,position,hidden").order("position").limit(1000);
    if (error || !verifiedDiceValues(request.mode, request.values, data ?? [])) throw new Error("Výsledek neodpovídá vašim uloženým kostkám.");
    const body = request.mode === "touch" ? `${profiles[request.who].name}: ${request.values.join(" · ")}` : request.values.join(" · ");
    return { title: `🎲 Kostky lásky — hodil/a ${name}`.slice(0, 80), body: body.slice(0, 200), tag: "dice", notificationId: `dice-${request.actor}` };
  }
  const id = request.id ?? "";
  const query = request.table === "moods" ? client.from("moods").select("*").eq("partner", request.actor)
    : request.table === "daily_answers" ? client.from("daily_answers").select("*").eq("partner", request.actor).eq("day", request.day ?? "")
    : request.table === "messages" ? client.from("messages").select("*").eq("id", id)
    : request.table === "moments" ? client.from("moments").select("*").eq("id", id)
    : request.table === "kisses" ? client.from("kisses").select("*").eq("id", id)
    : request.table === "wishes" ? client.from("wishes").select("*").eq("id", id)
    : request.table === "promises" ? client.from("promises").select("*").eq("id", id)
    : request.table === "plans" ? client.from("plans").select("*").eq("id", id)
    : request.table === "partner_tasks" ? client.from("partner_tasks").select("*").eq("id", id)
    : client.from("goals").select("*").eq("id", id);
  const { data: row, error } = await query.maybeSingle();
  if (error || !row) throw new Error("Uložená akce pro upozornění není dostupná.");
  return { ...recordPushContent(request.table, noticeRowSchema.parse(row), request.actor, name), notificationId: `${request.table}-${request.id ?? request.day ?? request.actor}` };
}