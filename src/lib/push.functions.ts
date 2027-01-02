import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { pushRequestSchema } from "@/lib/push-request";
import { z } from "zod";

/** A member can test only their own saved device, with fixed non-private text. */
export const testPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ endpoint: z.string().min(1).max(4000) }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const { data: member, error: memberError } = await context.supabase.from("couple_members").select("partner").eq("user_id", context.userId).maybeSingle();
    if (memberError || !member) throw new Error("Nemáš oprávnění zkoušet upozornění.");
    const { data: row, error } = await context.supabase.from("push_subscriptions").select("endpoint, p256dh, auth, discreet, partner").eq("endpoint", data.endpoint).eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Registraci telefonu nelze ověřit.");
    if (!row || (member.partner !== null && row.partner !== member.partner)) return { status: "not-registered" as const };
    const { getVapidCredentials } = await import("@/lib/vapid.server");
    const credentials = getVapidCredentials();
    if (!credentials) return { status: "not-configured" as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { deliverWebPush } = await import("@/lib/push-delivery.server");
    const status = await deliverWebPush(supabaseAdmin, row, { title: "Pro Tebe", body: "Zkušební upozornění pro tento telefon", tag: "test", url: "/", notificationId: crypto.randomUUID() }, credentials);
    return { status };
  });

export const sendPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pushRequestSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: membership, error: memberError } = await context.supabase.from("couple_members").select("partner").eq("user_id", context.userId).maybeSingle();
    if (memberError || !membership || (membership.partner !== null && membership.partner !== data.actor)) throw new Error("Nemáš oprávnění posílat upozornění");
    const to = data.actor === "frantisek" ? "michaela" : "frantisek";
    const { resolvePushContent } = await import("@/lib/push-content.server");
    const content = await resolvePushContent(context.supabase, data);

    const { getVapidCredentials } = await import("@/lib/vapid.server");
    const credentials = getVapidCredentials();
    if (!credentials) return { sent: 0, skipped: "not-configured" as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { categoryFromTag, shouldNotify } = await import("@/lib/together-rules");
    const { data: prefs } = await supabaseAdmin
      .from("notification_prefs")
      .select("category, enabled")
      .eq("partner", to);
    if (!shouldNotify(prefs ?? [], categoryFromTag(content.tag))) {
      return { sent: 0, skipped: "muted" as const };
    }

    const { data: members, error: membersError } = await supabaseAdmin.from("couple_members").select("user_id").or(`partner.eq.${to},partner.is.null`);
    if (membersError) throw new Error("Příjemce upozornění nelze ověřit.");
    if (!members?.length) return { sent: 0 };
    const { data: rows, error } = await supabaseAdmin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth, discreet")
      .eq("partner", to)
      .in("user_id", members.map((member) => member.user_id));
    if (error) throw error;
    if (!rows || rows.length === 0) return { sent: 0 };

    const { deliverWebPush } = await import("@/lib/push-delivery.server");
    let sent = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        const status = await deliverWebPush(supabaseAdmin, row, {
          ...content,
          url: "/",
        }, credentials);
        if (status === "sent") sent += 1;
        else if (status === "failed") failed += 1;
      } catch (error) {
        failed += 1;
        console.error("Push error", error);
      }
    }
    return { sent, failed };
  });
