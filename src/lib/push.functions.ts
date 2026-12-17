import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { safeNotificationPath } from "@/lib/together-rules";

export interface SendPushInput {
  to: "frantisek" | "michaela";
  title: string;
  body: string;
  tag?: string | undefined;
  url?: string | undefined;
  notificationId?: string | undefined;
}

export const sendPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: SendPushInput) => {
    if (input.to !== "frantisek" && input.to !== "michaela") {
      throw new Error("Neznámý příjemce");
    }
    return {
      to: input.to,
      title: String(input.title).slice(0, 80),
      body: String(input.body).slice(0, 200),
      tag: input.tag ? String(input.tag).slice(0, 40) : undefined,
      url: safeNotificationPath(input.url === undefined ? undefined : String(input.url)),
      notificationId: input.notificationId ? String(input.notificationId).slice(0, 100) : undefined,
    } satisfies SendPushInput;
  })
  .handler(async ({ data, context }) => {
    const { data: isMember, error: memberError } = await context.supabase.rpc("is_couple_member", {
      _user_id: context.userId,
    });
    if (memberError) throw memberError;
    if (!isMember) throw new Error("Nemáš oprávnění posílat upozornění");

    const { getVapidCredentials } = await import("@/lib/vapid.server");
    const credentials = getVapidCredentials();
    if (!credentials) return { sent: 0, skipped: "not-configured" as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { categoryFromTag, shouldNotify } = await import("@/lib/together-rules");
    const { data: prefs } = await supabaseAdmin
      .from("notification_prefs")
      .select("category, enabled")
      .eq("partner", data.to);
    if (!shouldNotify(prefs ?? [], categoryFromTag(data.tag))) {
      return { sent: 0, skipped: "muted" as const };
    }

    const { data: rows, error } = await supabaseAdmin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth, discreet")
      .eq("partner", data.to);
    if (error) throw error;
    if (!rows || rows.length === 0) return { sent: 0 };

    const { deliverWebPush } = await import("@/lib/push-delivery.server");
    let sent = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        const status = await deliverWebPush(supabaseAdmin, row, {
          title: data.title,
          body: data.body,
          tag: data.tag ?? "protebe",
          url: data.url ?? "/",
          ...(data.notificationId ? { notificationId: data.notificationId } : {}),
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
