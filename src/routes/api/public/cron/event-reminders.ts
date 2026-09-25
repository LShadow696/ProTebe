import { createFileRoute } from "@tanstack/react-router";

interface EventRow {
  id: string;
  title: string;
  notes: string | null;
  starts_at: string;
  all_day: boolean;
  remind_minutes: number;
}

export const Route = createFileRoute("/api/public/cron/event-reminders")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("Authorization") ?? "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: secretRow } = await supabaseAdmin
          .from("app_secrets")
          .select("value")
          .eq("name", "cron_token")
          .maybeSingle();
        if (!secretRow || token !== secretRow.value) {
          return new Response("Unauthorized", { status: 401 });
        }

        const now = Date.now();
        const horizon = new Date(now + 8 * 24 * 3600_000).toISOString();
        const { data: events, error } = await supabaseAdmin
          .from("events")
          .select("id, title, notes, starts_at, all_day, remind_minutes")
          .eq("done", false)
          .is("reminded_at", null)
          .gte("starts_at", new Date(now - 3600_000).toISOString())
          .lte("starts_at", horizon);
        if (error) return Response.json({ error: error.message }, { status: 500 });

        const due = ((events ?? []) as EventRow[]).filter((e) => {
          if (e.remind_minutes < 0) return false;
          const start = new Date(e.starts_at).getTime();
          return start - e.remind_minutes * 60_000 <= now;
        });
        if (due.length === 0) return Response.json({ sent: 0 });

        const { getVapidCredentials } = await import("@/lib/vapid.server");
        const credentials = getVapidCredentials();
        if (!credentials) {
          return Response.json({ error: "push-not-configured" }, { status: 500 });
        }
        const { subject, publicKey, privateKey } = credentials;

        const { data: subs } = await supabaseAdmin
          .from("push_subscriptions")
          .select("endpoint, p256dh, auth");

        const { buildPushPayload } = await import("@block65/webcrypto-web-push");
        const stale: string[] = [];
        let sent = 0;

        for (const event of due) {
          const start = new Date(event.starts_at);
          const when = start.toLocaleString("cs-CZ", {
            weekday: "long",
            day: "numeric",
            month: "long",
            ...(event.all_day ? {} : { hour: "2-digit", minute: "2-digit" }),
            timeZone: "Europe/Prague",
          });
          const notes = (event.notes ?? "").trim();
          const description = notes
            ? ` · ${notes.slice(0, 140)}${notes.length > 140 ? "…" : ""}`
            : "";
          for (const sub of subs ?? []) {
            try {
              const payload = await buildPushPayload(
                {
                  data: {
                    // Hlavní titulek = název události, tělo = datum a popis.
                    title: `⏰ ${event.title}`,
                    body: event.all_day
                      ? `Celodenní · ${when}${description}`
                      : `${when}${description}`,
                    tag: `event-${event.id}`,
                    url: "/",
                  },
                  options: { ttl: 6 * 60 * 60, urgency: "high" },
                },
                {
                  endpoint: sub.endpoint,
                  expirationTime: null,
                  keys: { p256dh: sub.p256dh, auth: sub.auth },
                },
                { subject, publicKey, privateKey },
              );
              const res = await fetch(sub.endpoint, {
                method: payload.method,
                headers: payload.headers,
                body: payload.body as unknown as BodyInit,
              });
              if (res.status === 404 || res.status === 410) stale.push(sub.endpoint);
              else if (res.ok) sent += 1;
            } catch (e) {
              console.error("Reminder push failed", e);
            }
          }
          await supabaseAdmin
            .from("events")
            .update({ reminded_at: new Date(now).toISOString() })
            .eq("id", event.id);
        }

        if (stale.length > 0) {
          await supabaseAdmin.from("push_subscriptions").delete().in("endpoint", stale);
        }

        return Response.json({ sent, events: due.length });
      },
    },
  },
});
