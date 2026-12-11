import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface SendPushInput {
  to: "frantisek" | "michaela";
  title: string;
  body: string;
  tag?: string | undefined;
  url?: string | undefined;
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
      url: input.url ? String(input.url).slice(0, 200) : undefined,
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
    if (!credentials) {
      return { sent: 0, skipped: "not-configured" as const };
    }
    const { subject, publicKey, privateKey } = credentials;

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
      .select("endpoint, p256dh, auth")
      .eq("partner", data.to);
    if (error) throw error;
    if (!rows || rows.length === 0) return { sent: 0 };

    const { buildPushPayload } = await import("@block65/webcrypto-web-push");
    const stale: string[] = [];
    let sent = 0;
    let failed = 0;

    for (const row of rows) {
      const subscription = {
        endpoint: row.endpoint,
        expirationTime: null,
        keys: { p256dh: row.p256dh, auth: row.auth },
      };
      try {
        const payload = await buildPushPayload(
          {
            data: {
              title: data.title,
              body: data.body,
              tag: data.tag ?? "protebe",
              url: data.url ?? "/",
            },
            options: { ttl: 60 * 60, urgency: "high" },
          },
          subscription,
          { subject, publicKey, privateKey },
        );

        const send = () => fetch(row.endpoint, {
          method: payload.method,
          headers: payload.headers,
          body: payload.body as unknown as BodyInit,
        });
        let res = await send().catch(() => null);
        // One retry for temporary push-service failures.
        if (!res || res.status === 429 || res.status >= 500) {
          await new Promise((r) => setTimeout(r, 800));
          res = await send();
        }

        if (res.status === 404 || res.status === 410) {
          stale.push(row.endpoint);
        } else if (!res.ok) {
          failed += 1;
          console.error(`Push failed [${res.status}]: ${await res.text()}`);
        } else {
          sent += 1;
        }
      } catch (e) {
        failed += 1;
        console.error("Push error", e);
      }
    }

    if (stale.length > 0) {
      await supabaseAdmin.from("push_subscriptions").delete().in("endpoint", stale);
    }

    return { sent, failed };
  });
